use rusqlite::{params, Connection, Result};
use std::path::PathBuf;

pub struct Database {
    pub conn: Connection,
}

impl Database {
    /// 初始化或连接数据库
    pub fn new(db_path: PathBuf) -> Result<Self> {
        let conn = Connection::open(db_path)?;
        Self::init_tables(&conn)?;
        Ok(Self { conn })
    }

    /// 创建必要的表结构 (元数据表用于存 salt，api_keys 表用于存加密数据)
    fn init_tables(conn: &Connection) -> Result<()> {
        // 创建配置信息存储表（用于存储密码盐值等非敏感公开元数据）
        conn.execute(
            "CREATE TABLE IF NOT EXISTS metadata (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )",
            [],
        )?;

        // 创建 API Keys 存储表
        conn.execute(
            "CREATE TABLE IF NOT EXISTS api_keys (
                id TEXT PRIMARY KEY,
                provider TEXT NOT NULL,
                name TEXT NOT NULL,
                key_ciphertext BLOB NOT NULL,
                tags TEXT,
                is_active INTEGER DEFAULT 1,
                last_ping_status TEXT,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                base_url TEXT
            )",
            [],
        )?;

        // Try to add base_url column for existing databases (ignore error if it already exists)
        let _ = conn.execute("ALTER TABLE api_keys ADD COLUMN base_url TEXT", []);

        Ok(())
    }

    /// 存储元数据
    pub fn save_metadata(&self, key: &str, value: &str) -> Result<()> {
        self.conn.execute(
            "INSERT OR REPLACE INTO metadata (key, value) VALUES (?1, ?2)",
            params![key, value],
        )?;
        Ok(())
    }

    /// 获取元数据
    pub fn get_metadata(&self, key: &str) -> Result<Option<String>> {
        let mut stmt = self
            .conn
            .prepare("SELECT value FROM metadata WHERE key = ?1")?;
        let mut rows = stmt.query(params![key])?;

        if let Some(row) = rows.next()? {
            Ok(Some(row.get(0)?))
        } else {
            Ok(None)
        }
    }

    pub fn insert_api_key(
        &self,
        id: &str,
        provider: &str,
        name: &str,
        ciphertext: &[u8],
        tags: &str,
        now: u64,
        base_url: Option<&str>,
    ) -> Result<()> {
        self.conn.execute(
            "INSERT INTO api_keys (id, provider, name, key_ciphertext, tags, created_at, updated_at, base_url) 
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![id, provider, name, ciphertext, tags, now, now, base_url],
        )?;
        Ok(())
    }

    pub fn fetch_all_keys(
        &self,
    ) -> Result<
        Vec<(
            String,
            String,
            String,
            Vec<u8>,
            Option<String>,
            i64,
            i64,
            Option<String>,
            Option<String>,
        )>,
    > {
        let mut stmt = self.conn.prepare(
            "SELECT id, provider, name, key_ciphertext, tags, is_active, created_at, last_ping_status, base_url FROM api_keys WHERE is_active = 1"
        )?;
        let rows = stmt.query_map([], |row| {
            Ok((
                row.get(0)?,
                row.get(1)?,
                row.get(2)?,
                row.get(3)?,
                row.get(4)?,
                row.get(5)?,
                row.get(6)?,
                row.get(7)?,
                row.get(8)?,
            ))
        })?;

        let mut results = Vec::new();
        for r in rows {
            results.push(r?);
        }
        Ok(results)
    }

    pub fn fetch_key_ciphertext_by_id(&self, id: &str) -> Result<Option<Vec<u8>>> {
        let mut stmt = self
            .conn
            .prepare("SELECT key_ciphertext FROM api_keys WHERE id = ?1 AND is_active = 1")?;
        let mut rows = stmt.query(params![id])?;

        if let Some(row) = rows.next()? {
            Ok(Some(row.get(0)?))
        } else {
            Ok(None)
        }
    }

    pub fn fetch_key_info_by_id(
        &self,
        id: &str,
    ) -> Result<Option<(Vec<u8>, String, Option<String>)>> {
        let mut stmt = self
            .conn
            .prepare("SELECT key_ciphertext, provider, base_url FROM api_keys WHERE id = ?1 AND is_active = 1")?;
        let mut rows = stmt.query(params![id])?;

        if let Some(row) = rows.next()? {
            Ok(Some((row.get(0)?, row.get(1)?, row.get(2)?)))
        } else {
            Ok(None)
        }
    }

    pub fn update_ping_status(&self, id: &str, status: &str) -> Result<()> {
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs();

        self.conn.execute(
            "UPDATE api_keys SET last_ping_status = ?1, updated_at = ?2 WHERE id = ?3",
            params![status, now, id],
        )?;
        Ok(())
    }

    /// 删除指定 API Key
    pub fn delete_api_key(&self, id: &str) -> Result<usize> {
        let affected = self
            .conn
            .execute("DELETE FROM api_keys WHERE id = ?1", params![id])?;
        Ok(affected)
    }

    /// 更新 API Key 的元信息（提供商、名称、标签）
    pub fn update_api_key_meta(
        &self,
        id: &str,
        provider: &str,
        name: &str,
        tags: &str,
        base_url: Option<&str>,
    ) -> Result<()> {
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs();

        self.conn.execute(
            "UPDATE api_keys SET provider = ?1, name = ?2, tags = ?3, base_url = ?4, updated_at = ?5 WHERE id = ?6",
            params![provider, name, tags, base_url, now, id],
        )?;
        Ok(())
    }

    /// 更新 API Key 的密文（用户修改了 Key 原文时调用）
    pub fn update_api_key_secret(&self, id: &str, ciphertext: &[u8]) -> Result<()> {
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs();

        self.conn.execute(
            "UPDATE api_keys SET key_ciphertext = ?1, updated_at = ?2 WHERE id = ?3",
            params![ciphertext, now, id],
        )?;
        Ok(())
    }
}
