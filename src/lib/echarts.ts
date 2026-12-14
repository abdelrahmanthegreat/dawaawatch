import * as echarts from "echarts/core";
import { BarChart, LineChart, MapChart } from "echarts/charts";
import {
  AriaComponent, GeoComponent, GridComponent, LegendComponent,
  MarkLineComponent, MarkPointComponent, TooltipComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

// Register only the chart types and features used by DawaaWatch.
echarts.use([
  MapChart, LineChart, BarChart, AriaComponent, GeoComponent, GridComponent,
  LegendComponent, MarkLineComponent, MarkPointComponent, TooltipComponent, CanvasRenderer,
]);

export { echarts };
