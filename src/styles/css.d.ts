declare module '*.css' {
  const styles: Record<string, string>;
  export default styles;
}

declare module '*.html?raw' {
  const html: string;
  export default html;
}
