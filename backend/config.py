"""
全局配置管理 - settings.json持久化
"""
import json
import os
import sys
from typing import Dict, Any


def get_app_dir():
    """获取应用数据目录"""
    try:
        if getattr(sys, 'frozen', False):
            app_dir = os.path.dirname(sys.executable)
        else:
            app_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        test_path = os.path.join(app_dir, "_test_write.tmp")
        with open(test_path, 'w') as f:
            f.write('test')
        os.remove(test_path)
        return app_dir
    except Exception:
        return os.path.expanduser('~')


def get_settings_path():
    """获取设置文件绝对路径"""
    app_dir = get_app_dir()
    os.makedirs(app_dir, exist_ok=True)
    return os.path.join(app_dir, "settings.json")


# 全局设置对象
_settings: Dict[str, Any] = {
    "doubao_api_key": "",
    "doubao_model": "",
    "qwen_api_key": "",
    "qwen_model": "",
    "ernie_api_key": "",
    "ernie_model": "",
    "default_model": "doubao"
}


def load_settings():
    """从文件加载设置到全局对象"""
    global _settings
    settings_path = get_settings_path()
    try:
        if os.path.exists(settings_path):
            with open(settings_path, 'r', encoding='utf-8') as f:
                loaded = json.load(f)
                _settings.update(loaded)
                print(f"Settings loaded from: {settings_path}")
                return
    except Exception as e:
        print(f"Error loading settings: {e}")

    # 尝试备用路径
    fallback_path = os.path.join(os.path.expanduser('~'), '辟谣Agent_settings.json')
    try:
        if os.path.exists(fallback_path):
            with open(fallback_path, 'r', encoding='utf-8') as f:
                loaded = json.load(f)
                _settings.update(loaded)
                print(f"Settings loaded from fallback: {fallback_path}")
    except Exception as e:
        print(f"Error loading fallback settings: {e}")


def save_settings(settings: Dict[str, Any]) -> bool:
    """保存设置到文件，同时更新全局对象"""
    global _settings
    _settings.update(settings)

    try:
        settings_path = get_settings_path()
        os.makedirs(os.path.dirname(settings_path), exist_ok=True)
        with open(settings_path, 'w', encoding='utf-8') as f:
            json.dump(_settings, f, indent=2, ensure_ascii=False)
        print(f"Settings saved to: {settings_path}")
        return True
    except Exception as e:
        print(f"Error saving settings: {e}")
        # 备用路径
        try:
            fallback_path = os.path.join(os.path.expanduser('~'), '辟谣Agent_settings.json')
            with open(fallback_path, 'w', encoding='utf-8') as f:
                json.dump(_settings, f, indent=2, ensure_ascii=False)
            print(f"Settings saved to fallback: {fallback_path}")
            return True
        except Exception as e2:
            print(f"Error saving to fallback: {e2}")
            return False


def get_settings_dict() -> Dict[str, Any]:
    """获取当前设置的副本"""
    return dict(_settings)


# 启动时加载
load_settings()
