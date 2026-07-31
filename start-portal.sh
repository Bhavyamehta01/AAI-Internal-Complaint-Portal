#!/bin/bash
# ============================================================
# AAI Internal Complaint Portal — Startup Script
# Run this after every laptop restart to bring the portal up.
# Usage: ./start-portal.sh
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║         AAI Internal Complaint Portal                ║"
echo "║                 Starting up...                       ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""

# ─── Step 1: Start MySQL if not running ─────────────────────
echo "📦 Checking MySQL status..."

if mysqladmin -u root status &>/dev/null; then
    echo "✅ MySQL is already running."
else
    echo "🔄 MySQL is not running. Starting MySQL..."
    # Try Homebrew services first
    if command -v brew &>/dev/null; then
        # Start MySQL via launchctl (works even when brew services has bugs)
        MYSQL_PLIST=$(find /opt/homebrew/opt/mysql -name "homebrew.mxcl.mysql*.plist" 2>/dev/null | head -1)
        if [ -z "$MYSQL_PLIST" ]; then
            MYSQL_PLIST=$(find /usr/local/opt/mysql -name "homebrew.mxcl.mysql*.plist" 2>/dev/null | head -1)
        fi

        if [ -n "$MYSQL_PLIST" ]; then
            launchctl load "$MYSQL_PLIST" 2>/dev/null
        else
            # Fallback: start mysqld_safe directly
            mysqld_safe --datadir="$(mysql -u root -e 'select @@datadir' 2>/dev/null | tail -1)" &
        fi

        # Wait up to 15 seconds for MySQL to start
        echo "⏳ Waiting for MySQL to start..."
        for i in {1..15}; do
            if mysqladmin -u root status &>/dev/null; then
                echo "✅ MySQL started successfully!"
                break
            fi
            sleep 1
            if [ "$i" -eq 15 ]; then
                echo "❌ MySQL failed to start. Please start it manually."
                echo "   Run: mysqld_safe &"
                exit 1
            fi
        done
    fi
fi

# ─── Step 2: Verify DB connection from backend ──────────────
echo ""
echo "🔌 Verifying database connection..."
DB_NAME=$(grep DB_NAME "$BACKEND_DIR/.env" 2>/dev/null | cut -d= -f2 || echo "aai_complaints")
DB_USER=$(grep DB_USER "$BACKEND_DIR/.env" 2>/dev/null | cut -d= -f2 || echo "root")

if mysql -u "$DB_USER" -e "USE $DB_NAME;" &>/dev/null; then
    COMPLAINT_COUNT=$(mysql -u "$DB_USER" -se "SELECT COUNT(*) FROM $DB_NAME.complaints;" 2>/dev/null)
    echo "✅ Database '$DB_NAME' connected. ($COMPLAINT_COUNT complaints in database)"
else
    echo "⚠️  Could not connect to database '$DB_NAME'."
    echo "   Please check your .env file settings."
fi

# ─── Step 3: Start Backend Server ───────────────────────────
echo ""
echo "🚀 Starting AAI Portal backend server..."
echo "   Working directory: $BACKEND_DIR"
echo ""

cd "$BACKEND_DIR" || exit 1

# Check if something is already running on port 3000
PORT=$(grep PORT .env 2>/dev/null | cut -d= -f2 || echo "3000")
if lsof -i ":$PORT" -t &>/dev/null; then
    echo "⚠️  Port $PORT is already in use. A server may already be running."
    echo "   Opening portal in browser anyway..."
    open "http://localhost:$PORT"
    exit 0
fi

echo "╔══════════════════════════════════════════════════════╗"
echo "║  Portal running at: http://localhost:$PORT              ║"
echo "║  Press Ctrl+C to stop the server                    ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""

# Open browser automatically after 2 seconds
(sleep 2 && open "http://localhost:$PORT") &

# Start the server
node server.js
