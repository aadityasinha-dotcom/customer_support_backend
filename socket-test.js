import net from "node:net";

const socket = net.connect({
  host: "98.85.120.174",
  port: 5432,
});

socket.on("connect", () => {
  console.log("TCP Connected");
  socket.destroy();
});

socket.on("timeout", () => {
  console.log("Timeout");
});

socket.on("error", console.error);
