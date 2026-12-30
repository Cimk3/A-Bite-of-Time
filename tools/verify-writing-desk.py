"""Offline checks for the two optional Writing Desk client packs."""
from pathlib import Path
from zipfile import ZipFile
import json

root = Path(__file__).resolve().parents[1]
archives = root / "dist"
previous = {"PBR": "932306ad-107e-432f-84dc-636bca20b96e",
            "Lite": "754adb2c-1961-4575-9237-9661b512a643"}
forms = []
for variant, uuid in previous.items():
    with ZipFile(archives / f"FangcunDistrict-WritingDesk-1.2.0-{variant}.mcpack") as pack:
        assert pack.testzip() is None
        assert sorted(pack.namelist()) == ["manifest.json", "ui/server_form.json"]
        manifest = json.loads(pack.read("manifest.json"))
        assert manifest["header"]["uuid"] == uuid
        assert manifest["header"]["version"] == manifest["modules"][0]["version"] == [1, 2, 0]
        assert manifest.get("capabilities", []) == (["pbr"] if variant == "PBR" else [])
        forms.append(json.loads(pack.read("ui/server_form.json")))
ui, lite = forms
assert ui == lite
routes = ui["main_screen_content"]["modifications"][1]["value"][0]["server_form_factory"]["factory"]["control_ids"]
assert routes == {"long_form": "@server_form.long_form", "custom_form": "@server_form.fc_modal"}
writing = ui["fc_modal"]["controls"][1]["writing"]
assert "desk@server_form.fc_desk" in writing["controls"][0]
assert ui["fc_desk@common_dialogs.main_panel_no_buttons"]["$child_control"] == "server_form.fc_page"
body, hint, submit = ui["fc_page"]["controls"]
panel = body["manuscript"]
assert panel["type"] == "collection_panel" and panel["collection_name"] == "custom_form"
assert "factory" not in panel and "bindings" not in panel
assert len(panel["controls"]) == 1
field = panel["controls"][0]["custom_input@common.multiline_text_edit_box"]
assert field["collection_index"] == 0 and field["size"] == ["100%", "100%"]
assert field["$text_edit_box_grid_collection_name"] == panel["collection_name"]
assert field["$text_edit_box_content_binding_name"] == "#custom_input_text"
assert field["$text_edit_box_content_binding_type"] == "collection"
assert field["$text_box_name"] == "custom_input"
assert field["$text_edit_box_enabled_binding_type"] == "none"
assert all(field[k] is True for k in ("enabled", "focus_enabled", "enabled_newline"))
assert field["max_length"] >= 10000
assert submit["save@common_buttons.light_text_button"]["$pressed_button_name"] == "button.submit_custom_form"
print("Writing Desk PBR + Lite: archive, route, fixed field, focus flags and submit bindings OK")
