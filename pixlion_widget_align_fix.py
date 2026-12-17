# -*- coding: utf-8 -*-
"""控件对齐修复 —— 自 ComfyUI-PixLion v1.5.0 合并进 PixLion-Toolbox。

全局修复下拉列表 / 输入框等 DOM 控件与 canvas widget 宽度不一致导致的错位。
前端逻辑在 web/widget_align_fix.js，本文件只提供画布上的开关节点。

设置项：PixLion.WidgetAlignFix.Enabled（默认启用）
自检：控制台执行 PixLion.widgetAlignFix.diagnose()
"""


class PixLion_WidgetAlignFix:
    """画布上的可视化开关与自检入口，本身不参与图像/视频计算。"""

    DESCRIPTION = (
        "PixLion：全局修复下拉列表 / 输入框等 DOM 控件与 canvas widget 宽度不一致导致的错位。\n"
        "开启后对画布上所有节点生效，关闭时完整还原。\n"
        "点「🔍 自检诊断」按钮可查看有多少 widget 已生效。"
    )

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "enable": (
                    "BOOLEAN",
                    {"default": True, "label_on": "开启修复", "label_off": "关闭修复"},
                ),
            }
        }

    RETURN_TYPES = ("BOOLEAN",)
    RETURN_NAMES = ("enabled",)
    FUNCTION = "run"
    CATEGORY = "🦁 PixLion-Toolbox/性能与工具"

    def run(self, enable):
        return (enable,)


NODE_CLASS_MAPPINGS = {
    "PixLion_WidgetAlignFix": PixLion_WidgetAlignFix,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "PixLion_WidgetAlignFix": "🦁 控件对齐修复",
}
