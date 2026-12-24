import { notionImageHandler } from '../server/editorial/notionImageProxy.ts';

export default async function handler(req: any, res: any) {
  return notionImageHandler(req, res);
}
