# 导入节点
from .image_switch_node import ImageMultiSwitchNode
from .image_layout_node import ImageLayoutNode
from .make_image_batch_node import MakeImageBatchNode
from .image_aspect_ratio_node import ImageAspectRatioResizeNode
from .image_pad_direction_node import PixLionImagePadDirectionNode
from .prompt_brake_node import PromptBrakeNode
from .realtime_image_adjust_node import PixLionRealtimeImageAdjustNode
from .image_grid_stitcher_v2_node import ImageGridStitcherV2Node
from .pixlion_batch_image_grid_node import PixLionBatchImageGrid
from .pixlion_load_folder_images_node import PixLionLoadFolderImages
from .pixlion_safe_save_image_node import PixLionSafeSaveImage
from .pixlion_save_psd_node import PixLionSavePSD
from .pixlion_image_ratio_limit_node import PixLionImageRatioLimitNode
from .pixlion_batch_image_resize_node import PixLionBatchImageResize
from .pixlion_image_compression_node import PixLionImageCompressionNode
from .pixlion_random_prompt_line_extract_node import PixLionRandomPromptLineExtractNode
from .pixlion_random_prompt_line_combine_node import PixLionRandomPromptLineCombineNode
from .pixlion_prompt_line_repeat_node import PixLionPromptLineRepeatNode
from .pixlion_smart_memory_optimizer_node import PixLionSmartMemoryOptimizerNode
from .pixlion_image_color_box_node import PixLionImageColorBoxNode
from .pixlion_image_split_node import PixLionImageSplitNode
from .pixlion_image_unpack_node import PixLionImageUnpackNode
from .pixlion_image_watermark_node import PixLionImageWatermarkNode

# 前端资源目录
WEB_DIRECTORY = "./web"

# 节点注册配置
NODE_CLASS_MAPPINGS = {
    "PixLionImageMultiSwitchNode": ImageMultiSwitchNode,      # 多图片开关节点
    "PixLionImageLayoutNode": ImageLayoutNode,                # 图片排列节点
    "PixLionMakeImageBatchNode": MakeImageBatchNode,          # 制作图像批次节点
    "PixLionImageAspectRatioResizeNode": ImageAspectRatioResizeNode, # 按宽高比缩放节点
    "PixLionImagePadDirectionNode": PixLionImagePadDirectionNode, # 按方向外补画板
    "PixLionPromptBrakeNode": PromptBrakeNode,                # 提示词刹车节点
    "PixLionRealtimeImageAdjustNode": PixLionRealtimeImageAdjustNode,     # 实时图像调整节点
    "PixLionImageGridStitcherV2Node": ImageGridStitcherV2Node,          # 图片网格拼接 V2
    "PixLionBatchImageGrid": PixLionBatchImageGrid,                       # 🧱 批次图组合
    "PixLionLoadFolderImages": PixLionLoadFolderImages,                   # 📂 文件夹加载图像
    "PixLionSafeSaveImage": PixLionSafeSaveImage,                         # 💾 安全保存图像
    "PixLionSavePSD": PixLionSavePSD,                                     # 📄 保存为PSD
    "PixLionImageRatioLimitNode": PixLionImageRatioLimitNode,             # 📏 图像比尺寸限定
    "PixLionBatchImageResize": PixLionBatchImageResize,                   # 🔧 批量文件尺寸修改
    "PixLionImageCompressionNode": PixLionImageCompressionNode,           # 🗜️ 画质无损压缩
    "PixLionRandomPromptLineExtractNode": PixLionRandomPromptLineExtractNode,
    "PixLionRandomPromptLineCombineNode": PixLionRandomPromptLineCombineNode,
    "PixLionPromptLineRepeatNode": PixLionPromptLineRepeatNode,
    "PixLionSmartMemoryOptimizerNode": PixLionSmartMemoryOptimizerNode,
    "PixLionImageColorBoxNode": PixLionImageColorBoxNode,               # 🖱️ 图像分色框选
    "PixLionImageSplitNode": PixLionImageSplitNode,                     # ✂️ 图像分割
    "PixLionImageUnpackNode": PixLionImageUnpackNode,                   # 🗃️ 图像拆分
    "PixLionImageWatermarkNode": PixLionImageWatermarkNode,             # 💧 图像水印
}

# 节点显示名称映射
NODE_DISPLAY_NAME_MAPPINGS = {
    "PixLionImageMultiSwitchNode": "🔀 多图片开关节点",
    "PixLionImageLayoutNode": "🗂️ 图片排列节点",
    "PixLionMakeImageBatchNode": "📦 制作图像批次",
    "PixLionImageAspectRatioResizeNode": "📐 按宽高比缩放",
    "PixLionImagePadDirectionNode": "🖌️ 按方向外补画板",
    "PixLionPromptBrakeNode": "🛑 提示词刹车",
    "PixLionRealtimeImageAdjustNode": "🎨 实时图像调整",
    "PixLionImageGridStitcherV2Node": "🧩 图片网格拼接",
    "PixLionBatchImageGrid": "🧱 批次图组合",
    "PixLionLoadFolderImages": "📂 文件夹加载图像",
    "PixLionSafeSaveImage": "💾 安全保存图像",
    "PixLionSavePSD": "📄 保存为PSD",
    "PixLionImageRatioLimitNode": "📏 图像比尺寸限定",
    "PixLionBatchImageResize": "🔧 批量文件尺寸修改",
    "PixLionImageCompressionNode": "🗜️ 画质无损压缩",
    "PixLionRandomPromptLineExtractNode": "🎲 随机提示词行提取",
    "PixLionRandomPromptLineCombineNode": "🔗 随机提示词行组合",
    "PixLionPromptLineRepeatNode": "📋 提示词行复制",
    "PixLionSmartMemoryOptimizerNode": "🧠 显存丨内存智能优化",
    "PixLionImageColorBoxNode": "🖱️ 图像分色框选",
    "PixLionImageSplitNode": "✂️ 图像分割",
    "PixLionImageUnpackNode": "🗃️ 图像拆分",
    "PixLionImageWatermarkNode": "💧 图像水印",
}

# 导出所有节点
__all__ = ['NODE_CLASS_MAPPINGS', 'NODE_DISPLAY_NAME_MAPPINGS', 'WEB_DIRECTORY']

from .pixlion_face_swap_region import PixLionFaceSwapRegion
NODE_CLASS_MAPPINGS["PixLionFaceSwapRegion"] = PixLionFaceSwapRegion
NODE_DISPLAY_NAME_MAPPINGS["PixLionFaceSwapRegion"] = "🎭 局部换脸设置"

from .pixlion_face_harmonize import PixLionFaceHarmonize
NODE_CLASS_MAPPINGS["PixLionFaceHarmonize"] = PixLionFaceHarmonize
NODE_DISPLAY_NAME_MAPPINGS["PixLionFaceHarmonize"] = "🌈 换脸肤色、光影与朝向融合"

from . import pixlion_outfit_regions
NODE_CLASS_MAPPINGS.update(pixlion_outfit_regions.NODE_CLASS_MAPPINGS)
NODE_DISPLAY_NAME_MAPPINGS.update(pixlion_outfit_regions.NODE_DISPLAY_NAME_MAPPINGS)

from .pixlion_hem_guide import PixLionHemGuide
NODE_CLASS_MAPPINGS["PixLionHemGuide"] = PixLionHemGuide
NODE_DISPLAY_NAME_MAPPINGS["PixLionHemGuide"] = "👖 下摆版型与轮廓预览"

from .pixlion_outfit_pose_contract import PixLionOutfitPoseContract
NODE_CLASS_MAPPINGS["PixLionOutfitPoseContract"] = PixLionOutfitPoseContract
NODE_DISPLAY_NAME_MAPPINGS["PixLionOutfitPoseContract"] = "🧍 姿势取景约束 · 双向近景优先"

# 控件对齐修复（原 ComfyUI-PixLion v1.5.0，2026-12-11 合并进本包）
# 前端逻辑：web/widget_align_fix.js（扩展名 PixLion.WidgetAlignFix，设置项 PixLion.WidgetAlignFix.Enabled）
from .pixlion_widget_align_fix import PixLion_WidgetAlignFix
NODE_CLASS_MAPPINGS["PixLion_WidgetAlignFix"] = PixLion_WidgetAlignFix
NODE_DISPLAY_NAME_MAPPINGS["PixLion_WidgetAlignFix"] = "🦁 控件对齐修复"
