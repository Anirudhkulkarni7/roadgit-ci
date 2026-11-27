function validBroker(address) {
  const match = /^[a-zA-Z0-9._-]+:(\d+)$/.exec(address);
  return Boolean(match && Number(match[1]) >= 1 && Number(match[1]) <= 65535);
}

function readConfig(env) {
  const missing = ['KAFKA_BROKERS', 'KAFKA_USERNAME', 'KAFKA_PASSWORD']
    .filter((name) => !env[name]?.trim());
  if (missing.length) throw new Error('Missing required environment keys: ' + missing.join(', '));

  const brokers = env.KAFKA_BROKERS.split(',').map((address) => address.trim());
  if (!brokers.every(validBroker)) throw new Error('KAFKA_BROKERS requires host:port entries');

  const port = env.PORT ?? '4000';
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  const origin = env.CORS_ORIGIN ?? 'http://localhost:5173';
  if (!URL.canParse(origin) || !['http:', 'https:'].includes(new URL(origin).protocol) ||
      new URL(origin).origin !== origin) {
    throw new Error('CORS_ORIGIN requires one HTTP(S) origin');
  }
  return {
    port: Number(port),
    origin,
    brokers,
    username: env.KAFKA_USERNAME,
    password: env.KAFKA_PASSWORD,
  };
}

module.exports = { readConfig };
