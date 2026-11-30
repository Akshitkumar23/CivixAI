import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  serverExternalPackages: [
    'node:sqlite',
    'genkit',
    '@genkit-ai/core',
    '@genkit-ai/google-genai',
    '@opentelemetry/sdk-node',
    '@opentelemetry/instrumentation'
  ],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(self)' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
        ],
      },
    ];
  },
  async rewrites() {
    const mlUrl = process.env.CIVIX_API_URL || process.env.BACKEND_URL || process.env.ML_API_URL || 'http://127.0.0.1:8000';
    return [
      {
        source: '/v1/:path*',
        destination: `${mlUrl}/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
