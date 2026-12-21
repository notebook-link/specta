<!DOCTYPE html>
<html{{htmlAttributes}}>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="specta-hash" content="{{hash}}" />
    <title>{{title}}</title>
    <style>
      {{styles}}
    </style>
    <style>
      html,
      body {
        height: auto;
        overflow: auto !important;
      }
      body {
        background: {{background}} !important;
      }
      /* MathJax fonts from the CDN, JupyterLab serves its own */
      /* MathJax 3, used by JupyterLab 4.6 and earlier */
      @font-face {
        font-display: swap;
        font-family: MJXZERO;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Zero.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Main-Regular.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-B;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Main-Bold.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-I;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Math-Italic.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-MI;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Main-Italic.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-BI;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Math-BoldItalic.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-S1;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Size1-Regular.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-S2;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Size2-Regular.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-S3;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Size3-Regular.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-S4;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Size4-Regular.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-A;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_AMS-Regular.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-C;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Calligraphic-Regular.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-CB;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Calligraphic-Bold.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-FR;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Fraktur-Regular.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-FRB;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Fraktur-Bold.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-SS;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_SansSerif-Regular.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-SSB;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_SansSerif-Bold.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-SSI;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_SansSerif-Italic.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-SC;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Script-Regular.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-T;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Typewriter-Regular.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-V;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Vector-Regular.woff')
          format('woff');
      }
      @font-face {
        font-display: swap;
        font-family: MJXTEX-VB;
        src: url('{{cdn}}mathjax-full@3/es5/output/chtml/fonts/woff-v2/MathJax_Vector-Bold.woff')
          format('woff');
      }
      /* MathJax 4, used by JupyterLab 4.7 and later */
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-ZERO;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-zero.woff2')
          format('woff2');
        ascent-override: 70%;
        descent-override: 70%;
      }
      @font-face {
        font-display: swap;
        font-family: MJX-BRK;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-brk.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-N;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-n.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-B;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-b.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-I;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-i.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-BI;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-bi.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-F;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-f.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-FB;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-fb.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-SS;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-ss.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-SSB;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-ssb.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-SSI;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-ssi.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-M;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-m.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-SO;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-so.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-LO;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-lo.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-C;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-c.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-CB;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-cb.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-OS;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-os.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-OB;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-ob.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-MI;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-mi.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-V;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-v.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-S3;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-s3.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-TEX-S4;
        src: url('{{cdn}}@mathjax/mathjax-tex-font@4/chtml/woff2/mjx-tex-s4.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-MHC-M;
        src: url('{{cdn}}@mathjax/mathjax-mhchem-font-extension@4/chtml/woff2/mjx-mhc-m.woff2')
          format('woff2');
      }
      @font-face {
        font-display: swap;
        font-family: MJX-MHC-N;
        src: url('{{cdn}}@mathjax/mathjax-mhchem-font-extension@4/chtml/woff2/mjx-mhc-n.woff2')
          format('woff2');
      }
    </style>
    <!-- Only the saved theme shows until the page script picks one -->
    <style data-theme="{{savedTheme}}">
      {{savedThemeRules}}
    </style>
    <style data-theme="{{otherTheme}}" media="not all">
      {{otherThemeRules}}
    </style>
    {{scripts}}
  </head>
  <body{{bodyAttributes}}>
    {{content}}
    <script type="application/json" id="specta-themes">{{themes}}</script>
    <script>
      // Shows the theme the host asks for, like JupyterLite
      (function () {
        const bodies = JSON.parse(
          document.getElementById('specta-themes').textContent
        );
        const show = theme => {
          if (!theme || !bodies[theme]) {
            return;
          }
          document.querySelectorAll('style[data-theme]').forEach(style => {
            style.media = style.dataset.theme === theme ? 'all' : 'not all';
          });
          for (const [name, value] of Object.entries(bodies[theme])) {
            document.body.setAttribute(name, value);
          }
        };
        show(new URLSearchParams(location.hash.slice(1)).get('theme'));
        window.addEventListener('message', event => {
          if (event.data && event.data.type === 'THEME_CHANGED') {
            show(event.data.resolvedTheme);
          }
        });
      })();
    </script>
  </body>
</html>
