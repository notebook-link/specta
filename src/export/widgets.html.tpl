<!-- The scripts ipywidgets' "Embed widgets" uses -->
<script src="{{cdn}}requirejs@2.3.4/require.js"></script>
<!-- Widgets typeset the math in their labels with MathJax 2, like nbconvert -->
<script type="text/x-mathjax-config">
  MathJax.Hub.Config({
    skipStartupTypeset: true,
    messageStyle: 'none',
    tex2jax: {
      inlineMath: [
        ['$', '$'],
        ['\\(', '\\)']
      ],
      displayMath: [
        ['$$', '$$'],
        ['\\[', '\\]']
      ],
      processEscapes: true,
      processEnvironments: true
    }
  });
</script>
<script src="{{cdn}}mathjax@2.7.7/MathJax.js?config=TeX-AMS_CHTML,Safe"></script>
<script>
  require.config({
    baseUrl: '{{cdn}}@jupyter-widgets/html-manager@^1.0.1/dist/'
  });
</script>
<script
  src="{{cdn}}@jupyter-widgets/html-manager@^1.0.1/dist/embed-amd.js"
  data-jupyter-widgets-cdn="{{cdn}}"
></script>
<script type="application/vnd.jupyter.widget-state+json">{{widgetState}}</script>
