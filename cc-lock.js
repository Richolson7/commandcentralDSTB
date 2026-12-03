/* Runs from the document head. Hides the page before first paint. */
(function () {
  var html = document.documentElement;
  html.classList.add('cc-locked');
  var style = document.createElement('style');
  style.setAttribute('data-cc-lock', '1');
  style.textContent = [
    'html.cc-locked body{visibility:hidden}',
    'html.cc-locked #cc-gate{visibility:visible}',
    'html.cc-locked #cc-app{display:none!important}',
    'html.cc-open body{visibility:visible}',
    'html.cc-open #cc-gate{display:none!important}',
    '@media print{',
    'html.cc-locked #cc-app{display:none!important}',
    'html.cc-locked body>*:not(#cc-gate){display:none!important}',
    '}'
  ].join('');
  (document.head || html).appendChild(style);
})();
