import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell
} from "recharts";

function DetectionsPerImageChart({ graphData }) {

  if (!graphData?.detections_per_image) return null;

  const { counts, bins } = graphData.detections_per_image;

  const data = counts
    .map((count, i) => ({
      label: String(bins[i]),
      count
    }))
    .filter(d => d.count > 0);

  // find peak bar
  const peak = data.reduce((a, b) => (b.count > a.count ? b : a), data[0]);

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart
        data={data}
        margin={{ top: 10, right: 10, left: -10, bottom: 20 }}
        barCategoryGap="26%"
      >

        <CartesianGrid strokeDasharray="2 4" vertical={false} />

        <XAxis
          dataKey="label"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11 }}
          label={{
            value: "Detections per Image",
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
          cursor={{
            fill: "rgba(49, 87, 213, 0.08)",
            radius: 6
          }}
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
          formatter={(value) => `${value.toLocaleString()} images`}
          labelFormatter={(label) => `${label} detections/image`}
        />

        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
          {data.map((d, i) => (
            <Cell
              key={i}
              fill={d.label === peak.label ? "#8b2e8d" : "#ef07d0"}
            />
          ))}
        </Bar>

      </BarChart>
    </ResponsiveContainer>
  );
}

export default DetectionsPerImageChart;