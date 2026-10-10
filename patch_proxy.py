import re

path = 'src/app/api/proxy/[...path]/route.ts'
with open(path, 'r') as f:
    content = f.read()

old_proxy_logic = r"""    const cookieStore = await cookies\(\);
    const token = cookieStore\.get\("accessToken"\)\?\.value;

    const headers = new Headers\(req\.headers\);"""

new_proxy_logic = """    const cookieStore = await cookies();
    const token = cookieStore.get("accessToken")?.value;
    
    // If no token is present and it's not a public auth route, immediately return 401 Unauthorized
    if (!token && !path.startsWith("api/v1/auth") && !path.startsWith("auth")) {
      return NextResponse.json({ success: false, message: "Unauthorized. Please log in." }, { status: 401 });
    }

    const headers = new Headers(req.headers);"""

content = re.sub(old_proxy_logic, new_proxy_logic, content)

with open(path, 'w') as f:
    f.write(content)
