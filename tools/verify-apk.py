"""Verify debug APK contents against the exact production asset manifest (no runtime claims)."""
import hashlib, json, pathlib, sys, zipfile
apk=pathlib.Path(sys.argv[1])
with zipfile.ZipFile(apk) as z:
    assert z.testzip() is None
    manifest=json.loads(z.read("assets/asset-manifest.json"))
    assert manifest["assets"]
    for asset in manifest["assets"]:
        name=asset["path"].lstrip("/")
        assert hashlib.sha256(z.read("assets/"+name)).hexdigest()==asset["sha256"],name
    assert z.read("assets/asset-manifest.json")==pathlib.Path("dist/asset-manifest.json").read_bytes()
    print(json.dumps({"apk":apk.name,"bytes":apk.stat().st_size,"sha256":hashlib.sha256(apk.read_bytes()).hexdigest(),"verifiedAssets":len(manifest["assets"]),"productionVersion":manifest["version"],"runtimeDeviceTested":False},indent=2))
