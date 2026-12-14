import { resetDatabase } from "../../scripts/test-db.cjs";

export default function setup() {
  resetDatabase("test");
}
