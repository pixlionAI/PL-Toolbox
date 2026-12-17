import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";
import { ComfyWidgets } from "../../scripts/widgets.js";

app.registerExtension({
    name: "PixLion.SmartMemoryOptimizer",

    async setup() {
        api.addEventListener("pixlion.memopt.info", (event) => {
            const { node_id, info } = event.detail || {};
            if (node_id == null) return;

            const nodeIdNum = typeof node_id === "number" ? node_id : parseInt(String(node_id), 10);
            const node =
                app.graph.getNodeById(nodeIdNum) ??
                app.graph.getNodeById(String(node_id)) ??
                app.graph._nodes?.find(n => n && (n.id == node_id));
            if (!node || !node.pixlionMemoryInfoWidget) return;

            const text = String(info ?? "");
            node.pixlionMemoryInfoWidget.value = text || "（无信息）";
            app.graph.setDirtyCanvas(true, true);
        });

        api.addEventListener("executed", (event) => {
            const payload = event?.detail || {};
            const nodeId = payload.node ?? payload.node_id ?? payload.id ?? payload?.detail?.node ?? payload?.detail?.node_id;
            const output = payload.output ?? payload.outputs ?? payload?.detail?.output ?? payload?.detail?.outputs;
            if (nodeId == null) return;

            const nodeIdNum = typeof nodeId === "number" ? nodeId : parseInt(String(nodeId), 10);
            const node =
                app.graph.getNodeById(nodeIdNum) ??
                app.graph.getNodeById(String(nodeId)) ??
                app.graph._nodes?.find(n => n && (n.id == nodeId));
            if (!node || !node.pixlionMemoryInfoWidget) return;

            const ui = output?.ui ?? output?.output?.ui ?? output?.outputs?.ui ?? {};
            const raw = ui.pixlion_info ?? ui.text ?? ui.pixlion_info_text ?? "";
            const text = Array.isArray(raw) ? raw.join("\n") : String(raw ?? "");

            if (text) node.pixlionMemoryInfoWidget.value = text;
            app.graph.setDirtyCanvas(true, true);
        });
    },

    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name !== "PixLionSmartMemoryOptimizerNode") return;

        const onNodeCreated = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;

            const wrapper = ComfyWidgets["STRING"](this, "ℹ️ 运行信息", ["STRING", { multiline: true }], app);
            this.pixlionMemoryInfoWidget = wrapper.widget;
            this.pixlionMemoryInfoWidget.serialize = false;
            this.pixlionMemoryInfoWidget.value = "等待运行...";

            if (this.pixlionMemoryInfoWidget?.inputEl) {
                this.pixlionMemoryInfoWidget.inputEl.readOnly = true;
                this.pixlionMemoryInfoWidget.inputEl.style.height = "90px";
            }

            this.setSize([520, 360]);
            return r;
        };
    },
});
