import { createServer } from 'node:http';
import next from 'next';
import { Server as SocketServer } from 'socket.io';
import { getToken } from 'next-auth/jwt';
import type { NextApiRequest } from 'next';

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME ?? '0.0.0.0';
const port = Number(process.env.PORT ?? 3000);
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();
async function startServer() {
  await app.prepare();
  const httpServer = createServer((req, res) => handle(req, res));
  const io = new SocketServer(httpServer, {
    path: '/socket.io',
    cors: {
      origin: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
      credentials: true,
    },
  });
  const online = new Map<string, number>();
  io.use(async (socket, nextSocket) => {
    try {
      const token = await getToken({
        req: socket.request as unknown as NextApiRequest,
        secret: process.env.NEXTAUTH_SECRET,
      });
      if (!token?.sub) return nextSocket(new Error('Authentication required'));
      socket.data.userId = token.sub;
      nextSocket();
    } catch {
      nextSocket(new Error('Authentication required'));
    }
  });
  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;
    online.set(userId, (online.get(userId) ?? 0) + 1);
    socket.join(`user:${userId}`);
    socket.broadcast.emit('presence:online', { userId });
    socket.on('presence:check', (ids: unknown) => {
      if (Array.isArray(ids))
        socket.emit(
          'presence:result',
          ids.filter((id): id is string => typeof id === 'string' && online.has(id)),
        );
    });
    socket.on('disconnect', () => {
      const count = (online.get(userId) ?? 1) - 1;
      if (count < 1) {
        online.delete(userId);
        socket.broadcast.emit('presence:offline', { userId });
      } else online.set(userId, count);
    });
  });
  httpServer.listen(port, hostname, () =>
    console.log(`> Noxi ready on http://${hostname}:${port}`),
  );
}
void startServer().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
