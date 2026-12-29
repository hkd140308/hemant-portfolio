import type { NextConfig } from 'next';
/* poweredByHeader off keeps responses lean; agentRules off stops Next writing its own notes into the repo */
export default { poweredByHeader: false, agentRules: false, devIndicators: false } as NextConfig;
