// Built as a file, imported as its URL
declare module '*.html' {
  const url: string;
  export default url;
}

// Built as text
declare module '*.raw.css' {
  const css: string;
  export default css;
}
