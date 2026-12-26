#!/usr/bin/env python3
"""Cross-build the test-only macOS receiver on Windows. No downloads or uploads.

Offline prerequisites in out/跨端副屏核对/mac-cache
* Unpacked Zig 0.14.1 from https://ziglang.org/download/0.14.1/zig-x86_64-windows-0.14.1.zip
  sha256 554f5378228923ffd558eac35e21af020c73789d87afeabf4bfd16f2e6feed2c
* rcodesign.exe from https://github.com/indygreg/apple-platform-rs/releases/tag/apple-codesign/0.29.0
  x86_64-pc-windows-msvc.zip sha256 54bb500e2da7a8de02fcae0f331d1cac6e6d7173b4281042ff9c528ba3159aaa
* Existing local stable Rust toolchain with the Darwin linker flavor of rust-lld.

Only system library references go into the executable. The app is ad hoc
signed, not notarized. Use receivers/macOS/build.sh for a native SDK build.
"""
from hashlib import sha256
import os
from pathlib import Path
import shutil
import stat
import struct
import subprocess
import tempfile
import zipfile


ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "receivers/macOS"
OUT = ROOT / "out/跨端副屏核对"
CACHE = OUT / "mac-cache"
ZIG = CACHE / "zig-x86_64-windows-0.14.1"
APP = "Star Latitude Display.app"
TEST = "StarLatitude-Display-macOS-universal-test.zip"
SOURCE = "macOS-receiver-source.zip"
FILES = ("Display.m", "Display.swift", "Display.icns", "Info.plist", "ReceiverCore.h",
         "SLPlatform.h", "build.sh", "README.md", "试用说明.md")


def verify(path, expected):
    hasher = sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(2 ** 20), b""):
            hasher.update(block)
    if hasher.hexdigest() != expected:
        raise ValueError(f"Unexpected tool digest for {path.name}")
    return path


def run(command, folder):
    env = {k: v for k, v in os.environ.items()
           if k.upper() in ("SYSTEMROOT", "WINDIR", "COMSPEC", "SYSTEMDRIVE", "PATH", "PATHEXT")}
    env.update(TMP=str(folder), TEMP=str(folder), HOME=str(folder), USERPROFILE=str(folder),
               ZIG_GLOBAL_CACHE_DIR=str(CACHE / "global"), ZIG_LOCAL_CACHE_DIR=str(CACHE / "local"))
    subprocess.run(command, cwd=folder, env=env, check=True)


def sign(args, folder):
    rc = verify(CACHE / "rcodesign.exe", "4763d9e8a66a01a5cff91ad77071ec8a7032f2ebd103ba78fccddab397bb5dea")
    run([rc, "--config-file", "/dev/null", *args], folder)


def imports(folder):
    # Only public runtime classes used in Display.m. The final app loads these
    # from macOS; the generated link descriptions are never bundled.
    def framework(name, version):
        return f"/System/Library/Frameworks/{name}.framework/Versions/{version}/{name}"

    def stub(name, install, classes="", symbols=""):
        exports = symbols.split()
        for class_name in classes.split():
            exports.append("_OBJC_CLASS_$_" + class_name)
            if class_name in ("NSObject", "NSView"):
                exports.append("_OBJC_METACLASS_$_" + class_name)
        values = ", ".join("'" + x + "'" for x in exports)
        targets = "[ x86_64-macos, arm64-macos ]"
        lines = ["--- !tapi-tbd", "tbd-version: 4", f"targets: {targets}",
                 f"install-name: '{install}'", "exports:",
                 f"  - targets: {targets}", f"    symbols: [ {values} ]", "...", ""]
        path = folder / (name + ".tbd")
        path.write_text("\n".join(lines), encoding="ascii", newline="\n")
        return path

    return [
        stub("ObjC", "/usr/lib/libobjc.A.dylib", "NSObject",
             "__objc_empty_cache _objc_alloc _objc_autoreleasePoolPop _objc_autoreleasePoolPush "
             "_objc_msgSend _objc_msgSend_stret _objc_release _objc_retain _objc_retainAutoreleasedReturnValue "
             "_objc_storeStrong _objc_unsafeClaimAutoreleasedReturnValue"),
        stub("CF", framework("CoreFoundation", "A"), symbols="___CFConstantStringClassReference"),
        stub("Foundation", framework("Foundation", "C"),
             "NSString NSURL NSURLRequest NSHTTPURLResponse NSProcessInfo"),
        stub("AppKit", framework("AppKit", "C"),
             "NSApplication NSMenu NSMenuItem NSWindow NSButton NSTextField NSFont NSView "
             "NSSavePanel NSAlert NSColor NSBezierPath"),
        stub("WebKit", framework("WebKit", "A"), "WKWebView WKWebViewConfiguration WKWebsiteDataStore")
    ]

def universal(folder):
    compiler = verify(ZIG / "zig.exe", "1ddf230367e07738c4a769eae66c1db7469e37bd520e81c86356453d0db2b9fd")
    toolchains = Path.home() / ".rustup/toolchains"
    ld = next(toolchains.glob("stable-x86_64-pc-windows-msvc/lib/rustlib/x86_64-pc-windows-msvc/bin/rust-lld.exe"))
    libraries = [ZIG / "lib/libc/darwin/libSystem.tbd", *imports(folder)]
    result = bytearray(struct.pack(">II", 0xCAFEBABE, 2) + bytes(40))
    for index, arch in enumerate(["x86_64", "arm64"]):
        obj = folder / (arch + ".o")
        thin = folder / arch
        run([compiler, "-cc1", "-triple", arch + "-apple-macosx12.0.0", "-emit-obj",
             "-fobjc-runtime=macosx-12.0.0", "-fobjc-arc", "-fobjc-exceptions", "-fblocks",
             "-mrelocation-model", "pic", "-fgnuc-version=4.2.1", "-O2", "-x", "objective-c",
             "-isystem", ZIG / "lib/include", "-isystem", ZIG / "lib/libc/include/any-macos-any",
             "-Wall", "-Werror", SRC / "Display.m", "-o", obj], folder)
        run([ld, "-flavor", "darwin", "-arch", arch, "-platform_version", "macos", "12.0", "14.0",
             "-adhoc_codesign", "-o", thin, obj, *libraries], folder)
        payload = thin.read_bytes()
        magic, cpu, subtype = struct.unpack_from("<III", payload)
        if (magic, cpu) != (0xFEEDFACF, [0x1000007, 0x100000C][index]):
            raise ValueError("Unexpected Mach-O flavor")
        result.extend(bytes((-len(result)) % 16384))
        struct.pack_into(">IIIII", result, 8 + index * 20, cpu, subtype, len(result), len(payload), 14)
        result.extend(payload)
    return result


def pack(path, entries):
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data, executable in sorted(entries):
            info = zipfile.ZipInfo(name, date_time=(2026, 12, 26, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | (0o755 if executable else 0o644)) << 16
            archive.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(path) as archive:
        if archive.testzip() is not None:
            raise ValueError("Archive check failed")
    digest = sha256(path.read_bytes()).hexdigest()
    print(path.name, path.stat().st_size, digest)
    return digest


def main():
    with tempfile.TemporaryDirectory(prefix="bundle-", dir=CACHE) as temp:
        folder = Path(temp)
        app = folder / APP
        contents = app / "Contents"
        (contents / "MacOS").mkdir(parents=True)
        (contents / "Resources").mkdir()
        shutil.copyfile(SRC / "Info.plist", contents / "Info.plist")
        shutil.copyfile(SRC / "Display.icns", contents / "Resources/Display.icns")
        (contents / "MacOS/Display").write_bytes(universal(folder))
        sign(["sign", "--timestamp-url", "none", app], folder)
        items = [(p.relative_to(folder).as_posix(), p.read_bytes(), p == contents / "MacOS/Display")
                 for p in app.rglob("*") if p.is_file()]
        items.append(("试用说明.md", (SRC / "试用说明.md").read_bytes(), False))
        binary = pack(folder / TEST, items)
        source = pack(folder / SOURCE, [("receivers/macOS/" + f, (SRC / f).read_bytes(), f == "build.sh")
                                        for f in FILES])
        digestfile = "macOS-SHA256.txt"
        (folder / digestfile).write_text(f"{binary}  {TEST}\n{source}  {SOURCE}\n", encoding="utf-8", newline="\n")
        for artifact in (TEST, SOURCE, digestfile):
            os.replace(folder / artifact, OUT / artifact)


if __name__ == "__main__":
    main()
