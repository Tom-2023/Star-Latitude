#!/usr/bin/env python3
"""Offline package checks. These tests cannot prove Mac launch or Gatekeeper acceptance."""
from hashlib import sha256
from pathlib import Path
import os
import json
import plistlib
import stat
import struct
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "receivers/macOS"
OUT = ROOT / "out/跨端副屏核对"
BASE = "Star Latitude Display.app/Contents/"
BINARY = "StarLatitude-Display-macOS-universal-test.zip"

def test_core():
    csrc = ROOT / "tools/test-mac-receiver.c"
    versions = sorted(Path("C:/Program Files/Microsoft Visual Studio").glob("*/Community/VC/Tools/MSVC/*"))
    vs = versions[-1]
    sdk = Path("C:/Program Files (x86)/Windows Kits/10")
    kit = sorted(p.name for p in (sdk / "Include").glob("10.*") if (sdk / "Lib" / p.name).exists())[-1]
    tools = vs / "bin/Hostx64/x64"
    inc = [vs / "include", SRC, *(sdk / "Include" / kit / p for p in ("ucrt", "shared", "um"))]
    lib = [vs / "lib/x64", *(sdk / "Lib" / kit / p / "x64" for p in ("ucrt", "um"))]
    with tempfile.TemporaryDirectory(dir=OUT / "mac-cache") as work:
        tmp = Path(work)
        exe = tmp / "ReceiverCoreTest.exe"
        env = dict(os.environ, TEMP=work, TMP=work, PATH=str(tools)+os.pathsep+os.environ["PATH"])
        subprocess.run([tools / "cl.exe", "/nologo", "/std:c11", "/W4", "/WX", "/MT", "/utf-8",
                        *("/I"+str(p) for p in inc), csrc, "/Fe"+str(exe),
                        "/link", *("/LIBPATH:"+str(p) for p in lib)], cwd=work, env=env, check=True)
        subprocess.run([exe], cwd=work, env=env, check=True)

def unpack(fmt, buf, pos=0):
    return struct.unpack_from(fmt, buf, pos)

def sig_pages(data, offset, size, info, resources):
    # Check the hashes without relying on the producing signer's CLI. A
    # Developer ID signature and notarization are deliberately absent.
    blob = data[offset:offset+size]
    magic, length, count = unpack(">3I", blob)
    assert magic == 0xfade0cc0 and length <= size and count == 3
    parts = {}
    for i in range(count):
        tag, start = unpack(">II", blob, 12+i*8)
        sz, = unpack(">I", blob, start+4)
        assert start+sz <= length
        parts[tag] = blob[start:start+sz]
    assert len(parts[0x10000]) == 8  # empty CMS wrapper, ad hoc
    cd = parts[0]
    magic, sz, ver, flags, hashes, ident, special, pages, limit, width, kind, platform, power = unpack(">9I4B", cd)
    assert magic == 0xfade0c02 and sz == len(cd) and flags & 2 and limit == offset
    assert width == 32 and kind == 2 and power == 12 and special == 3
    assert cd[ident:].split(b"\0")[0] == b"app.starlatitude.receiver"
    for i, block in enumerate([info, parts[2], resources], 1):
        start = hashes - width*i
        assert cd[start:start+width] == sha256(block).digest()
    step = 1 << power
    assert pages == (limit+step-1)//step
    for i in range(pages):
        block = data[i*step:min((i+1)*step, limit)]
        start = hashes + width*i
        assert cd[start:start+width] == sha256(block).digest()
    return pages

def check_macho(binary, info, resources):
    assert unpack(">II", binary) == (0xcafebabe, 2)
    libs = {"/usr/lib/libSystem.B.dylib", "/usr/lib/libobjc.A.dylib"}
    for name, version in [("AppKit","C"), ("Foundation","C"), ("CoreFoundation","A"), ("WebKit","A")]:
        libs.add(f"/System/Library/Frameworks/{name}.framework/Versions/{version}/{name}")
    pages = {}
    end = 48
    for ix, cpu in enumerate([0x1000007,0x100000c]):
        arch, sub, start, size, shift = unpack(">5I", binary, 8+ix*20)
        assert arch == cpu and start >= end and start % (1<<shift) == 0 and shift >= 14
        end = start+size
        data = binary[start:end]
        assert len(data)==size and unpack("<4I",data)==(0xfeedfacf,arch,sub,2)
        n, total = unpack("<2I", data,16)
        commands, dylibs, p = set(), set(), 32
        for _ in range(n):
            cmd, length = unpack("<II", data,p)
            assert length>=8 and p+length<=len(data)
            commands.add(cmd)
            if cmd==0xc:
                off, = unpack("<I", data,p+8)
                dylibs.add(data[p+off:p+length].split(b"\0")[0].decode())
            if cmd==0x32: assert unpack("<II",data,p+8)==(1,12<<16)
            if cmd==0x1d:
                loc, span = unpack("<II",data,p+8)
                assert loc+span == len(data)
                pages[["x86_64","arm64"][ix]]=sig_pages(data,loc,span,info,resources)
            p+=length
        assert p==32+total and {0x80000028,0x32,0x1d}.issubset(commands)
        assert dylibs == libs
        assert all(x not in data for x in (b"/Users/",b":\\Users",b"secret=",b"pair=",b"/dev/null"))
        for method in ("exportLog:", "toggleFullScreen:", "nonPersistentDataStore", "connect:", "disconnect:"):
            assert method.encode()+b"\0" in data
    assert end==len(binary) and len(pages)==2
    return pages

def package():
    assert __debug__, "Do not pass -O"
    files = {filename: digest for digest, filename in
             (line.split("  ",1) for line in (OUT/"macOS-SHA256.txt").read_text().splitlines())}
    assert set(files)=={BINARY,"macOS-receiver-source.zip"}
    for filename, want in files.items():
        assert sha256((OUT/filename).read_bytes()).hexdigest()==want
    with zipfile.ZipFile(OUT/"macOS-receiver-source.zip") as archive:
        assert archive.testzip() is None
        assert archive.getinfo("receivers/macOS/build.sh").external_attr>>16==stat.S_IFREG|0o755
        for name in archive.namelist():
            assert name.startswith("receivers/macOS/") and archive.read(name)==(ROOT/name).read_bytes()
    with zipfile.ZipFile(OUT/BINARY) as app:
        assert app.testzip() is None and len(app.namelist())==5
        for z in app.infolist():
            assert z.filename.startswith(BASE) or z.filename=="试用说明.md"
            assert z.create_system==3 and z.external_attr>>16==stat.S_IFREG|(0o755 if z.filename==BASE+"MacOS/Display" else 0o644)
        info=app.read(BASE+"Info.plist")
        assert info==(SRC/"Info.plist").read_bytes()
        plist=plistlib.loads(info)
        assert plist["CFBundleExecutable"]=="Display" and plist["LSMinimumSystemVersion"]=="12.0"
        assert plist["CFBundleIdentifier"]=="app.starlatitude.receiver"
        assert plist["NSLocalNetworkUsageDescription"] and not plist["NSAppTransportSecurity"].get("NSAllowsArbitraryLoads")
        icon=app.read(BASE+"Resources/"+plist["CFBundleIconFile"])
        assert unpack(">4sI4sI",icon)==(b"icns",len(icon),b"ic08",len(icon)-8)
        # A clean checkout has the original Harmony icon, whereas the desktop
        # icon is generated during the Windows UI build.
        assert icon[16:]==(ROOT/"receivers/harmony/AppScope/resources/base/media/app_icon.png").read_bytes()
        generated = ROOT/"MERIDIAN-1.2/app/assets/icon.png"
        if generated.exists():
            assert generated.read_bytes()==icon[16:]
        resources=app.read(BASE+"_CodeSignature/CodeResources")
        assert plistlib.loads(resources)["files2"]["Resources/Display.icns"]["hash2"]==sha256(icon).digest()
        pages=check_macho(app.read(BASE+"MacOS/Display"),info,resources)
    result={"build":"0.2","signed":"ad hoc","appleNotarization":False,"testedOnMac":False,
            "verifiedSha256Pages":pages,"addresses":42,"journalCapacity":64,"files":files}
    (Path(os.environ.get("SL_QA_CAPTURE", OUT))/"macOS-validation.json").write_text(json.dumps(result,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(result))

if __name__=="__main__":
    test_core()
    package()
