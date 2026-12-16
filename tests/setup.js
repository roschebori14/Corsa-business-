import {vi} from 'vitest';
import * as fake from './fake-db.js';
process.env.JWT_SECRET='test-secret';process.env.APP_URL='https://corsa.test';process.env.AI_DAILY_PER_IP='2';
vi.mock('@/lib/fb',()=>fake);
vi.mock('../lib/fb',()=>fake);
vi.mock('../lib/fb.js',()=>fake);
