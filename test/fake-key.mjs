// Print a service account key that belongs to no account, for bin/image-test.
// The server needs a key to start; the test makes no Google call.
import { generateKeyPairSync, randomUUID } from "node:crypto";

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const key = {
  type: "service_account",
  project_id: "image-test",
  private_key_id: randomUUID().replaceAll("-", ""),
  private_key: privateKey.export({ type: "pkcs8", format: "pem" }),
  client_email: "image-test@image-test.iam.gserviceaccount.com",
  client_id: "0",
  token_uri: "https://oauth2.googleapis.com/token",
};
process.stdout.write(JSON.stringify(key));
