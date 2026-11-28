import sqlite3

base = 'D:/opencode/jothi-enterprises/cloudflare-migration/'
conn = sqlite3.connect(':memory:')
conn.executescript(open(base + 'schema.sql', encoding='utf-8').read())
seed_lines = open(base + 'seed.sql', encoding='utf-8').readlines()
for i, line in enumerate(seed_lines, 1):
    if not line.strip():
        continue
    try:
        conn.execute(line)
    except Exception as exc:
        print('FAIL line', i, repr(line[:220]), exc)
        break

for table in ['roles', 'users', 'user_roles', 'categories', 'products', 'product_variants',
              'inventory', 'coupons', 'orders', 'carts', 'refresh_tokens']:
    print(table, conn.execute(f'select count(*) from {table}').fetchone()[0])
print('sample', conn.execute('select name, display_price from products limit 1').fetchone())
print('unicode', conn.execute("select name from products where name like '%Tulsi%'").fetchone())
