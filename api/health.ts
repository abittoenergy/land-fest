type VercelRes = { status: (code: number) => { json: (body: unknown) => void } };

export default function handler(_req: unknown, res: VercelRes) {
  res.status(200).json({ ok: true, node: process.version });
}
