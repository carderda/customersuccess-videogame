import { seedSource } from "../src/seed/seedSource";
import { sourceContract } from "./helpers/sourceContract";
import { StubSource } from "./helpers/stubSource";

sourceContract("seed", () => seedSource());
sourceContract("stub second source", () => new StubSource());
