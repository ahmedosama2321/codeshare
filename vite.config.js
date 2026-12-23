export default { server: { proxy: { '/ws': { target: 'ws://localhost:3000', ws: true } } } };
