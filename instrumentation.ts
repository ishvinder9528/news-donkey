export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { captureDetachedContext } = await import("./lib/detached");
  captureDetachedContext();
}
