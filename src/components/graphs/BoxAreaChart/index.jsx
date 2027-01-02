import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from "recharts";

function BoxAreaChart({ graphData }) {

  if (!graphData?.box_area_distribution) return null;

  const { counts, bins } = graphData.box_area_distribution;

  const data = counts
    .map((count, i) => ({
      label: (bins[i] * 100).toFixed(2),
      count
    }))
    .filter(d => d.count > 0);

  return (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart
        data={data}
        margin={{ top: 10, right: 10, left: -10, bottom: 20 }}
      >

        <defs>
          <linearGradient id="boxAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity={0.25}/>
            <stop offset="100%" stopColor="#10B981" stopOpacity={0.02}/>
          </linearGradient>
        </defs>

        <CartesianGrid strokeDasharray="2 4" vertical={false} />

        <XAxis
          dataKey="label"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11 }}
          interval={3}
          label={{
            value: "Box Area (% of image)",
            position: "insideBottom",
            offset: -10,
            fontSize: 12
          }}
        />

        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11 }}
        />

       <Tooltip
          cursor={{ stroke: "#3157D5", strokeWidth: 1, strokeDasharray: "4 3" }}
          contentStyle={{
            background: "#FFFFFF",
            border: "1px solid #E4E9F2",
            borderRadius: 10,
            padding: "10px 14px",
            boxShadow: "0 10px 24px rgba(23, 37, 84, 0.10), 0 2px 6px rgba(23, 37, 84, 0.05)",
            fontSize: 12.5,
            color: "#25324B"
          }}
          itemStyle={{
            color: "#25324B",
            fontWeight: 500
          }}
          labelStyle={{
            color: "#172554",
            fontWeight: 600,
            marginBottom: 4
          }}
          formatter={(value) => `${value.toLocaleString()} boxes`}
          labelFormatter={(label) => `Area ${label}%`}
        />
        <Area
          type="monotone"
          dataKey="count"
          stroke="#61f306"
          strokeWidth={2.5}
          fill="url(#boxAreaGradient)"
          dot={false}
          activeDot={{ r: 4 }}
        />

      </AreaChart>
    </ResponsiveContainer>
  );
}

export default BoxAreaChart;