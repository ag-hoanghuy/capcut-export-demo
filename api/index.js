// Hàm serverless của Vercel: dùng bản đã build (npm run build -> dist/).
module.exports = require('../dist/serverless').default;
