const { DateTime } = require("luxon");
const { createAdminApiMiddleware } = require("./admin-api");

module.exports = function (eleventyConfig) {
  // Passthrough copy for assets
  eleventyConfig.addPassthroughCopy("src/style.css");
  eleventyConfig.addPassthroughCopy("src/app.js");
  eleventyConfig.addPassthroughCopy("src/admin.js");
  eleventyConfig.addPassthroughCopy("src/theme.js");
  eleventyConfig.addPassthroughCopy("src/profile.json");
  eleventyConfig.addPassthroughCopy("src/favicon.png");
  eleventyConfig.addPassthroughCopy("src/images");
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy("src/robots.txt");

  eleventyConfig.addWatchTarget("src/profile.json");

  // Local dev server middleware for /api/* in the Admin Panel
  eleventyConfig.setServerOptions({
    middleware: [createAdminApiMiddleware(__dirname)],
  });

  // Date formatting filter for blog posts
  eleventyConfig.addFilter("readableDate", (dateObj) => {
    return DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat("dd LLL yyyy");
  });

  // Profile date formatting filter ("2025-07" -> "Jul 2025")
  eleventyConfig.addFilter("formatProfileDate", (raw, dateFormat = "MMM yyyy") => {
    if (!raw) return "";
    const s = String(raw).trim();
    if (s === "Present") return "Present";
    if (/^[A-Za-z]/.test(s)) return s;
    if (/^\d{4}-\d{2}$/.test(s)) {
      if (dateFormat === "yyyy-MM") return s;
      const [y, m] = s.split("-").map(Number);
      if (dateFormat === "yyyy") return String(y);
      const dt = DateTime.utc(y, m, 1);
      return dt.isValid ? dt.toFormat(dateFormat === "MMMM yyyy" ? "LLLL yyyy" : "LLL yyyy") : s;
    }
    return s;
  });

  // Allow only safe URL schemes in rendered links
  eleventyConfig.addFilter("safeUrl", (raw) => {
    const val = String(raw ?? "").trim();
    if (!val) return "#";
    if (val.startsWith("/") || val.startsWith("#")) return val;
    try {
      const u = new URL(val);
      if (u.protocol === "http:" || u.protocol === "https:" || u.protocol === "mailto:") {
        return val;
      }
    } catch {}
    return "#";
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data",
    },
    templateFormats: ["md", "njk", "html"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    dataTemplateEngine: "njk",
  };
};
