import { directory, preview, query, popularServices } from "@/lib/db";
import { user } from "@/lib/auth";
import { Dashboard, Login, type Stats } from "./ui";
export const metadata = {
  title: "RazlogHub Administration",
  robots: { index: false, follow: false },
};
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  if (!(await user())) return <Login local={preview} />;
  const data = await directory(true);
  await query(
    "delete from analytics_events where created_at<now()-$1::int*interval '1 day'",
    [data.settings.retention],
  );
  const stats = await query<Stats>(
    "select to_char(created_at at time zone 'Europe/Sofia','YYYY-MM-DD') as day,kind,source,business_id,topic,count(*)::int n from analytics_events group by 1,2,3,4,5 order by 1",
  );
  const reports = await query(
    "select r.id,r.message,b.name from information_reports r left join businesses b on b.id=r.business_id where not resolved order by r.created_at desc",
  );
  const media = (
    await query("select url from media order by created_at desc")
  ).map((x) => x.url);
  return (
    <Dashboard
      popular={await popularServices()}
      start={Number((await searchParams).tab) || 0}
      data={data}
      stats={stats}
      reports={reports}
      media={media}
      local={preview}
    />
  );
}
