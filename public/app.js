/* Trang demo: hiển thị timeline và gọi POST /export. Không dùng thư viện ngoài. */
(function () {
  'use strict';

  /** Tính vị trí các clip theo phần trăm của tổng thời lượng (thuần, có test). */
  function layoutTimeline(timeline) {
    var assets = new Map((timeline.assets || []).map(function (a) { return [a.id, a]; }));
    var tracks = timeline.tracks || [];
    var totalMs = 0;
    tracks.forEach(function (track) {
      (track.clips || []).forEach(function (clip) {
        totalMs = Math.max(totalMs, clip.startMs + clip.durationMs);
      });
    });
    var rows = tracks.map(function (track, index) {
      var clips = (track.clips || []).map(function (clip) {
        var kind;
        var label;
        if (track.kind === 'text') {
          kind = 'text';
          label = String(clip.text).split('\n')[0];
        } else {
          var asset = assets.get(clip.assetId);
          kind = asset ? asset.type : 'unknown';
          label = asset ? asset.file : String(clip.assetId);
        }
        return {
          kind: kind,
          label: label,
          startMs: clip.startMs,
          durationMs: clip.durationMs,
          left: totalMs ? (clip.startMs / totalMs) * 100 : 0,
          width: totalMs ? (clip.durationMs / totalMs) * 100 : 0,
        };
      });
      return { name: track.name || 'Track ' + (index + 1), clips: clips };
    });
    // Lớp trên cùng hiển thị ở hàng đầu, giống các phần mềm dựng video.
    rows.reverse();
    return { totalMs: totalMs, rows: rows };
  }

  function formatSeconds(ms) {
    return (ms / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + 's';
  }

  if (typeof document === 'undefined') {
    module.exports = { layoutTimeline: layoutTimeline };
    return;
  }

  var $ = function (selector) { return document.querySelector(selector); };
  var jsonBox = $('#json');
  var exportButton = $('#export');
  var statusEl = $('#status');
  var sample = null;

  function setStatus(text, kind) {
    statusEl.textContent = text;
    statusEl.className = 'status' + (kind ? ' ' + kind : '');
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderTimeline(timeline) {
    var host = $('#timeline');
    host.replaceChildren();
    var layout = layoutTimeline(timeline);
    $('#tl-name').textContent = timeline.name ? '· ' + timeline.name : '';
    var canvas = timeline.canvas || {};
    $('#tl-meta').textContent =
      canvas.width + '×' + canvas.height + ' · ' + timeline.fps + ' fps · ' + formatSeconds(layout.totalMs);

    var ruler = el('div', 'row');
    ruler.appendChild(el('div'));
    var rulerLane = el('div', 'ruler');
    var totalSec = layout.totalMs / 1000;
    var step = Math.max(1, Math.ceil(totalSec / 8));
    for (var s = 0; s <= totalSec; s += step) {
      var tick = el('span', '', s + 's');
      tick.style.left = (s / totalSec) * 100 + '%';
      rulerLane.appendChild(tick);
    }
    ruler.appendChild(rulerLane);
    host.appendChild(ruler);

    layout.rows.forEach(function (row) {
      var line = el('div', 'row');
      line.appendChild(el('div', 'row-label', row.name));
      var lane = el('div', 'lane');
      row.clips.forEach(function (clip) {
        var bar = el('div', 'clip ' + clip.kind, clip.label);
        bar.style.left = clip.left + '%';
        bar.style.width = clip.width + '%';
        bar.title = clip.label + ' · ' + formatSeconds(clip.startMs) + ' → ' + formatSeconds(clip.startMs + clip.durationMs);
        lane.appendChild(bar);
      });
      line.appendChild(lane);
      host.appendChild(line);
    });
  }

  function readTimeline() {
    try {
      var timeline = JSON.parse(jsonBox.value);
      if (typeof timeline !== 'object' || timeline === null) throw new Error('not an object');
      return timeline;
    } catch (error) {
      return null;
    }
  }

  function onJsonInput() {
    var timeline = readTimeline();
    if (!timeline) {
      exportButton.disabled = true;
      setStatus('JSON không hợp lệ, hãy kiểm tra lại dấu ngoặc và dấu phẩy.', 'error');
      return;
    }
    try {
      renderTimeline(timeline);
    } catch (error) {
      exportButton.disabled = true;
      setStatus('Không hiển thị được timeline: dữ liệu thiếu hoặc sai cấu trúc.', 'error');
      return;
    }
    exportButton.disabled = false;
    setStatus('Sẵn sàng xuất.');
  }

  function errorMessage(body, status) {
    var message = body && body.message;
    if (Array.isArray(message)) return message.join('; ');
    return message || 'Lỗi ' + status;
  }

  function fileNameFrom(response, fallback) {
    var header = response.headers.get('Content-Disposition') || '';
    var match = /filename="([^"]+)"/.exec(header);
    return match ? match[1] : fallback;
  }

  function formatSize(bytes) {
    return (bytes / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' MB';
  }

  async function exportZip() {
    var timeline = readTimeline();
    if (!timeline) return;
    exportButton.disabled = true;
    setStatus('Đang xuất…');
    try {
      var response = await fetch('/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(timeline),
      });
      if (!response.ok) {
        var body = await response.json().catch(function () { return null; });
        throw new Error(errorMessage(body, response.status));
      }
      var blob = await response.blob();
      var name = fileNameFrom(response, (timeline.name || 'capcut-export') + '.zip');
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
      setStatus('Đã tải ' + name + ' (' + formatSize(blob.size) + '). Làm theo các bước bên dưới để mở trong CapCut.', 'ok');
    } catch (error) {
      setStatus('Không xuất được: ' + error.message, 'error');
    } finally {
      exportButton.disabled = false;
    }
  }

  async function loadSample() {
    try {
      var response = await fetch('/export/sample');
      if (!response.ok) throw new Error('Lỗi ' + response.status);
      sample = await response.json();
      jsonBox.value = JSON.stringify(sample, null, 2);
      onJsonInput();
    } catch (error) {
      setStatus('Không tải được dữ liệu mẫu: ' + error.message, 'error');
    }
  }

  jsonBox.addEventListener('input', onJsonInput);
  exportButton.addEventListener('click', exportZip);
  $('#reset').addEventListener('click', function () {
    if (!sample) return;
    jsonBox.value = JSON.stringify(sample, null, 2);
    onJsonInput();
  });
  loadSample();
})();
