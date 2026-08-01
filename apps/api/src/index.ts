import app from "./app.js";
import { env } from "./config.js";
import { config } from "dotenv";

config({ path: ".env.local" });
app.listen(env.PORT, () => {
  console.log(`Server is running on port ${env.PORT}`);
});
