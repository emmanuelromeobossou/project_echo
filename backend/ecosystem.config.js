// PM2 — garde le backend Echo vivant, le relance au crash et au reboot.
// Fork mode (instance unique) : Socket.io impose la sticky session si on scale,
// donc on reste sur 1 process tant qu'on n'a pas branché l'adapter Redis.

module.exports = {
  apps: [
    {
      name: 'echo-backend',
      script: 'src/server.js',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      max_memory_restart: '512M',
      env: { NODE_ENV: 'production' },
      out_file: '/var/log/echo/out.log',
      error_file: '/var/log/echo/err.log',
      merge_logs: true,
      time: true
    }
  ]
}
