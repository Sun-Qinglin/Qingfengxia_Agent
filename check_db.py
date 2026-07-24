"""检查数据库状态"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from backend.database import engine, SessionLocal, DATABASE_PATH
from backend.models.conversation import Conversation

print("=" * 60)
print("数据库路径:", DATABASE_PATH)
print("数据库文件存在:", os.path.exists(DATABASE_PATH))
if os.path.exists(DATABASE_PATH):
    print("数据库文件大小:", os.path.getsize(DATABASE_PATH), "bytes")
print("=" * 60)

# 检查数据库表
print()
print("检查数据库表...")
from sqlalchemy import inspect
inspector = inspect(engine)
tables = inspector.get_table_names()
print("已存在的表:", tables)

if "conversations" in tables:
    print("✓ conversations 表已创建")
else:
    print("✗ conversations 表不存在")

# 检查记录数
print()
print("检查对话记录...")
db = SessionLocal()
try:
    count = db.query(Conversation).count()
    print(f"数据库中共有 {count} 条对话记录")
    if count > 0:
        records = db.query(Conversation).all()
        for r in records:
            print(f"  - [{r.id}] {r.user_input[:30]}... model={r.model_used}")
except Exception as e:
    print(f"查询失败: {e}")
finally:
    db.close()

print()
print("=" * 60)
print("检查完成")
print("=" * 60)
