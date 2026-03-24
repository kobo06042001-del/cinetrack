import type { CSSProperties } from "react";

declare global {
  namespace React {
    namespace JSX {
      interface IntrinsicElements {
        "lite-youtube": {
          videoid: string;
          style?: CSSProperties;
        };
      }
    }
  }
}

export {};
