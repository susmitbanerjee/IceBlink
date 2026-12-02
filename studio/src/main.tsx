import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ApiProvider } from "./api/ApiContext";
import { createApi } from "./api/createApi";
import { App } from "./app/App";
import "./tokens/fonts.css";
import "./tokens/tokens.css";
import "./app/global.css";

const root = document.getElementById("root");
if (root === null) {
  throw new Error("Studio's index.html has no #root element, so there is nowhere to render.");
}
void createApi().then((api) => {
  createRoot(root).render(
    <StrictMode>
      <ApiProvider api={api}>
        <App />
      </ApiProvider>
    </StrictMode>,
  );
});
