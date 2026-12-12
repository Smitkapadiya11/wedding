import { createRoot } from "react-dom/client";
import App from "./App";
import "./style.css";

document.getElementById("boot")?.remove();
createRoot(document.getElementById("root")).render(<App />);
