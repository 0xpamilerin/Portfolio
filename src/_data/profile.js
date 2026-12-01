const fs = require("fs");
const path = require("path");

module.exports = function () {
  const filePath = path.join(__dirname, "..", "profile.json");
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw);
};
