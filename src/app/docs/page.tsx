"use client";

import { useEffect } from "react";

export default function ApiDocsPage() {
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/swagger-ui-dist@5/swagger-ui.css";
    document.head.appendChild(link);

    // Force light theme within the swagger container
    const style = document.createElement("style");
    style.id = "swagger-light-override";
    style.textContent = `
      #swagger-ui-container {
        color-scheme: light;
        background: #fff;
        min-height: 100vh;
      }
      #swagger-ui-container .swagger-ui,
      #swagger-ui-container .swagger-ui .wrapper,
      #swagger-ui-container .swagger-ui .opblock-tag,
      #swagger-ui-container .swagger-ui .opblock .opblock-summary-description,
      #swagger-ui-container .swagger-ui .opblock .opblock-summary-operation-id,
      #swagger-ui-container .swagger-ui .response-col_status,
      #swagger-ui-container .swagger-ui .response-col_links,
      #swagger-ui-container .swagger-ui table thead tr th,
      #swagger-ui-container .swagger-ui .parameter__name,
      #swagger-ui-container .swagger-ui .parameter__type,
      #swagger-ui-container .swagger-ui .info .title,
      #swagger-ui-container .swagger-ui .info p,
      #swagger-ui-container .swagger-ui .info li {
        color: #3b4151 !important;
      }
    `;
    document.head.appendChild(style);

    const script = document.createElement("script");
    script.src = "https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js";
    script.onload = () => {
      // @ts-expect-error - SwaggerUIBundle loaded from CDN
      window.SwaggerUIBundle({
        url: "/openapi.json",
        dom_id: "#swagger-ui",
        presets: [
          // @ts-expect-error - SwaggerUIBundle loaded from CDN
          window.SwaggerUIBundle.presets.apis,
        ],
        layout: "BaseLayout",
        deepLinking: true,
      });
    };
    document.body.appendChild(script);

    return () => {
      link.remove();
      style.remove();
      script.remove();
    };
  }, []);

  return (
    <div id="swagger-ui-container">
      <div id="swagger-ui" />
    </div>
  );
}
