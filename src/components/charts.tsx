import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { mnt, mntShort, pct } from "../lib/format";

const AXIS = { fontSize: 12, fill: "#545E82" };
const PIE_COLORS = ["#0B1437", "#6244E8", "#2F6FEB", "#57B4E8", "#B3A4F5", "#9AA3C0"];
const tooltipStyle = { borderRadius: 12, border: "1px solid #E1E5F2", fontSize: 13 };

export function MoneyBars({ data }: { data: { name: string; value: number; color: string }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ left: 8, right: 8 }}>
        <CartesianGrid stroke="#E1E5F2" vertical={false} />
        <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} interval={0} />
        <YAxis tick={AXIS} tickFormatter={mntShort} width={78} tickLine={false} axisLine={false} />
        <Tooltip formatter={(v) => [mnt(Number(v)), "Дүн"]} contentStyle={tooltipStyle} cursor={{ fill: "#F3F5FC" }} />
        <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={64}>
          {data.map((d) => <Cell key={d.name} fill={d.color} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ExpenseDonut({ data }: { data: { name: string; value: number }[] }) {
  const items = data.filter((d) => d.value > 0);
  const total = items.reduce((a, d) => a + d.value, 0);
  return (
    <div className="grid items-center gap-2 sm:grid-cols-2">
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie data={items} dataKey="value" nameKey="name" innerRadius={58} outerRadius={94} paddingAngle={2}>
            {items.map((d, i) => <Cell key={d.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
          </Pie>
          <Tooltip formatter={(v) => mnt(Number(v))} contentStyle={tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="space-y-2 text-sm">
        {items.map((d, i) => (
          <li key={d.name} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-muted"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />{d.name}</span>
            <span className="num font-bold">{pct((d.value / total) * 100)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CategoryRadar({ data }: { data: { name: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={270}>
      <RadarChart data={data} outerRadius="68%">
        <PolarGrid stroke="#E1E5F2" />
        <PolarAngleAxis dataKey="name" tick={{ ...AXIS, fontSize: 11 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Radar dataKey="value" stroke="#6244E8" strokeWidth={2} fill="#6244E8" fillOpacity={0.22} />
        <Tooltip formatter={(v) => [`${v}/100`, "Гүйцэтгэл"]} contentStyle={tooltipStyle} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function TrendLine({ data }: { data: { name: string; health: number; risk: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={230}>
      <LineChart data={data} margin={{ left: -18, right: 12, top: 8 }}>
        <CartesianGrid stroke="#E1E5F2" vertical={false} />
        <XAxis dataKey="name" tick={AXIS} tickLine={false} />
        <YAxis domain={[0, 100]} tick={AXIS} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Line dataKey="health" name="Эрүүл мэндийн оноо" stroke="#6244E8" strokeWidth={3} />
        <Line dataKey="risk" name="Эрсдэлийн оноо" stroke="#C9363F" strokeWidth={2} strokeDasharray="6 4" />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function CountBars({ data, label }: { data: { name: string; value: number }[]; label: string }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(200, data.length * 38)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
        <XAxis type="number" tick={AXIS} allowDecimals={false} />
        <YAxis type="category" dataKey="name" tick={{ ...AXIS, fontSize: 11 }} width={130} tickLine={false} />
        <Tooltip formatter={(v) => [v as number, label]} contentStyle={tooltipStyle} cursor={{ fill: "#F3F5FC" }} />
        <Bar dataKey="value" fill="#6244E8" radius={[0, 6, 6, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}
