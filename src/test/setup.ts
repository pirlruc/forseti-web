import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body><div id=\"root\"></div></body></html>", {
  url: "https://forseti.test/",
});
const view = dom.window;

function install(name: string, value: unknown): void {
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}

install("window", view);
install("document", view.document);
install("navigator", view.navigator);
install("localStorage", view.localStorage);
install("history", view.history);
install("location", view.location);
install("HTMLElement", view.HTMLElement);
install("HTMLInputElement", view.HTMLInputElement);
install("HTMLSelectElement", view.HTMLSelectElement);
install("HTMLFormElement", view.HTMLFormElement);
install("Event", view.Event);
install("PopStateEvent", view.PopStateEvent);
install("Node", view.Node);
install("IS_REACT_ACT_ENVIRONMENT", true);
