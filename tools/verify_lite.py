"""Independent Lite archive audit. Compare the final ZIP contents against the original meshes and behavior."""
from pathlib import Path, PurePosixPath
from zipfile import ZipFile
from io import BytesIO
import json, hashlib
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
version=json.loads((root/'package.json').read_text(encoding='utf8'))['version']
brand='FangcunDistrict-Lite'
def check():
    sums=(dist/'SHA256SUMS.txt').read_text().splitlines()
    assert len(sums)==4
    for row in sums:
        digest,name=row.split('  ')
        assert hashlib.sha256((dist/name).read_bytes()).hexdigest()==digest
    labels={}
    with ZipFile(dist/f'{brand}-{version}.mcaddon') as addon:
        assert addon.testzip() is None
        assert len(addon.namelist())==2
        for kind in ['BP','RP']:
            data=addon.read(f'FoodAndTable_{kind}.mcpack')
            assert (dist/f'{brand}_{kind}-{version}.mcpack').read_bytes()==data
            source=root/'packs'/f'FoodAndTable_{kind}'
            with ZipFile(BytesIO(data)) as pack:
                assert pack.testzip() is None
                names=set(pack.namelist())
                assert len(names)==len(pack.namelist())
                expected={p.relative_to(source).as_posix() for p in source.rglob('*') if p.is_file()
                          and not p.name.endswith(('_mer.png','.texture_set.json'))}
                assert names==expected
                m=json.loads(pack.read('manifest.json'))
                old=json.loads((source/'manifest.json').read_bytes())
                assert m['header']['version']==old['header']['version']==list(map(int,version.split('.')))
                assert 'Lite' in m['header']['name'] and 'capabilities' not in m
                assert m['header']['uuid']!=old['header']['uuid']
                labels[kind]=m
                for file in names:
                    path=PurePosixPath(file)
                    assert '..' not in path.parts and not path.is_absolute() and chr(92) not in file
                    if file in {'manifest.json','mcpe_food_build.json','functions/mcpe_food/build_info.mcfunction'}:
                        continue
                    out=pack.read(file)
                    if file.endswith('.png'):
                        assert out[:8]==b'\x89PNG\r\n\x1a\n'
                        if file.startswith('textures/items/'):
                            assert int.from_bytes(out[16:20],'big')==int.from_bytes(out[20:24],'big')==32
                        continue
                    original=(source/file).read_bytes().replace(b'\r\n',b'\n')
                    assert out==original,file
    assert any(d.get('uuid')==labels['RP']['header']['uuid'] for d in labels['BP']['dependencies'])
    with ZipFile(dist/f'{brand}-source-{version}.zip') as src:
        assert src.testzip() is None
        assert 'tools/package-lite.mjs' in src.namelist()
        for file in src.namelist():
            assert src.read(file)==(root/file).read_bytes()
    report=json.loads((dist/'lite-report.json').read_bytes())
    report.update(status='passed',gameEngineTested=False)
    (dist/'lite-archive.json').write_text(json.dumps(report,indent=2))
    print('Lite: CRC, SHA256, identifiers, behavior, geometry, source and 32px icons verified.')
if __name__=='__main__':
    check()
