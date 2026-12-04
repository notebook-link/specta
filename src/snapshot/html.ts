/**
 * Turn a rendered Specta view into a static HTML page.
 */
export function renderHtml(options: {
  node: HTMLElement;
  title: string;
}): string {
  const { node, title } = options;
  const clone = node.cloneNode(true) as HTMLElement;

  clone.querySelectorAll('script').forEach(script => script.remove());

  // Cloning a canvas does not copy what is drawn on it
  const canvases = node.querySelectorAll('canvas');
  clone.querySelectorAll('canvas').forEach((canvas, index) => {
    const image = document.createElement('img');
    try {
      image.src = canvases[index].toDataURL();
    } catch (e) {
      return;
    }
    image.className = canvas.className;
    image.style.cssText = canvas.style.cssText;
    canvas.replaceWith(image);
  });

  const css = Array.from(document.styleSheets)
    .map(sheet => {
      try {
        return Array.from(sheet.cssRules)
          .map(rule => rule.cssText)
          .join('\n');
      } catch (e) {
        // Cross-origin stylesheet
        return '';
      }
    })
    .join('\n');

  return `<!DOCTYPE html>
<html${Private.attributes(document.documentElement)}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${Private.escape(title)}</title>
<style>
${css}
html, body { height: auto; overflow: auto; }
</style>
</head>
<body${Private.attributes(document.body)}>
${clone.outerHTML}
</body>
</html>
`;
}

namespace Private {
  export function escape(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  export function attributes(element: Element): string {
    return Array.from(element.attributes)
      .map(
        attr => ` ${attr.name}="${escape(attr.value).replace(/"/g, '&quot;')}"`
      )
      .join('');
  }
}
