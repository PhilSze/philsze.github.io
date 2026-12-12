"use strict";
const VERSION = "20261212-theme";
const THEME = '<script src="js/theme.js?v=' + VERSION + '"></script>';
const STYLES = /href="css\/(home|contact|consent|portfolio|football-live|media-lab|campaign-monitor|career|insights|resume)\.css(?:\?[^"]*)?"/g;
function applyThemeAssets(html) {
  return html.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i, head => {
    if (!/<meta\b[^>]*name="theme-color"/i.test(head)) throw Error("Missing theme-color metadata");
    if (/<script\b[^>]*src="js\/theme\.js(?:\?[^"]*)?"[^>]*><\/script>/i.test(head)) {
      head = head.replace(/<script\b[^>]*src="js\/theme\.js(?:\?[^"]*)?"[^>]*><\/script>/i, THEME);
    } else {
      const firstStyle = /<link\b[^>]*rel="stylesheet"[^>]*>/i;
      if (!firstStyle.test(head)) throw Error("Missing stylesheet");
      head = head.replace(firstStyle, match => THEME + "\n  " + match);
    }
    return head.replace(STYLES, (_, name) => 'href="css/' + name + '.css?v=' + VERSION + '"');
  });
}
module.exports = { applyThemeAssets, VERSION };
