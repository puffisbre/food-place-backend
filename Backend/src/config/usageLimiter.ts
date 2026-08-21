import fs from "node:fs/promises";
import path from "node:path";

const USAGE_FILE = path.join(process.cwd(), "data", "usage.json");
const LIMIT = Number(process.env.MONTHLY_API_LIMIT ?? 300);

type UsageData = {
  month: string; // "2026-08"
  count: number;
};

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

async function readUsage(): Promise<UsageData> {
  try {
    const raw = await fs.readFile(USAGE_FILE, "utf8");
    const data = JSON.parse(raw) as UsageData;
    if (data.month !== currentMonth()) {
      return { month: currentMonth(), count: 0 };
    }
    return data;
  } catch {
    return { month: currentMonth(), count: 0 };
  }
}

async function writeUsage(data: UsageData) {
  await fs.mkdir(path.dirname(USAGE_FILE), { recursive: true });
  await fs.writeFile(USAGE_FILE, JSON.stringify(data, null, 2));
}

export async function assertWithinMonthlyLimit() {
  const usage = await readUsage();
  if (usage.count >= LIMIT) {
    const err = new Error("Månadsgräns för API-anrop är nådd");
    (err as Error & { status: number }).status = 429;
    throw err;
  }
}

export async function incrementMonthlyUsage() {
  const usage = await readUsage();
  usage.count += 1;
  usage.month = currentMonth();
  await writeUsage(usage);
  return { used: usage.count, limit: LIMIT };
}