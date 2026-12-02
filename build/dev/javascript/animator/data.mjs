//# sourceMappingURL=data.mjs.map
import * as $int from "../gleam_stdlib/gleam/int.mjs";
import * as $list from "../gleam_stdlib/gleam/list.mjs";
import * as $result from "../gleam_stdlib/gleam/result.mjs";
import * as $string from "../gleam_stdlib/gleam/string.mjs";
import {
  storageGet as storage_get,
  storageSet as storage_set,
  promptDrawingName as prompt_drawing_name,
} from "./data_ffi.mjs";
import {
  Ok,
  Error,
  Empty as $Empty,
  List$Empty$const as $List$Empty$const,
  prepend as listPrepend,
  CustomType as $CustomType,
} from "./gleam.mjs";

export { prompt_drawing_name, storage_get, storage_set };

export class Library extends $CustomType {
  constructor(current, drawings) {
    super();
    this.current = current;
    this.drawings = drawings;
  }
}
export const Library$Library = (current, drawings) =>
  new Library(current, drawings);
export const Library$isLibrary = (value) => value instanceof Library;
export const Library$Library$current = (value) => value.current;
export const Library$Library$0 = (value) => value.current;
export const Library$Library$drawings = (value) => value.drawings;
export const Library$Library$1 = (value) => value.drawings;

const storage_key = "animator_library_v1";

function encode_str(s) {
  let len = $list.length($string.to_utf_codepoints(s));
  return ($int.to_string(len) + ":") + s;
}

/**
 * Save the open drawing name and all drawings to localStorage.
 */
export function save_library(lib) {
  let encoded = encode_str(lib.current) + $list.fold(
    lib.drawings,
    "",
    (acc, entry) => {
      let name = entry[0];
      let source = entry[1];
      return (acc + encode_str(name)) + encode_str(source);
    },
  );
  return storage_set(storage_key, encoded);
}

function read_length(loop$cps, loop$acc) {
  while (true) {
    let cps = loop$cps;
    let acc = loop$acc;
    if (cps instanceof $Empty) {
      return new Error(undefined);
    } else {
      let cp = cps.head;
      let rest = cps.tail;
      let $ = $string.utf_codepoint_to_int(cp) === 58;
      if ($) {
        let _block;
        let _pipe = acc;
        let _pipe$1 = $list.reverse(_pipe);
        _block = $string.from_utf_codepoints(_pipe$1);
        let digits = _block;
        return $result.try$(
          $int.parse(digits),
          (n) => {
            let $1 = n >= 0;
            if ($1) {
              return new Ok([n, rest]);
            } else {
              return new Error(undefined);
            }
          },
        );
      } else {
        loop$cps = rest;
        loop$acc = listPrepend(cp, acc);
      }
    }
  }
}

function decode_str(cps) {
  return $result.try$(
    read_length(cps, $List$Empty$const),
    (_use0) => {
      let len = _use0[0];
      let after_colon = _use0[1];
      let $ = $list.split(after_colon, len);
      let chunk = $[0];
      let rest = $[1];
      let $1 = $list.length(chunk) === len;
      if ($1) {
        return new Ok([$string.from_utf_codepoints(chunk), rest]);
      } else {
        return new Error(undefined);
      }
    },
  );
}

function decode_pairs(cps, acc) {
  if (cps instanceof $Empty) {
    return new Ok($list.reverse(acc));
  } else {
    return $result.try$(
      decode_str(cps),
      (_use0) => {
        let name = _use0[0];
        let rest1 = _use0[1];
        return $result.try$(
          decode_str(rest1),
          (_use0) => {
            let source = _use0[0];
            let rest2 = _use0[1];
            return decode_pairs(rest2, listPrepend([name, source], acc));
          },
        );
      },
    );
  }
}

function decode_library(raw) {
  let cps = $string.to_utf_codepoints(raw);
  return $result.try$(
    decode_str(cps),
    (_use0) => {
      let current = _use0[0];
      let rest = _use0[1];
      return $result.try$(
        decode_pairs(rest, $List$Empty$const),
        (drawings) => {
          if (drawings instanceof $Empty) {
            return new Error(undefined);
          } else {
            let first_name = drawings.head[0];
            let _block;
            let $ = $list.any(
              drawings,
              (entry) => { return entry[0] === current; },
            );
            if ($) {
              _block = current;
            } else {
              _block = first_name;
            }
            let resolved_current = _block;
            return new Ok(new Library(resolved_current, drawings));
          }
        },
      );
    },
  );
}

/**
 * Restore the library from localStorage, falling back to `defaults` if absent
 * or invalid.
 */
export function load_library(defaults) {
  let _block;
  if (defaults instanceof $Empty) {
    _block = new Library(
      "Untitled",
      listPrepend(["Untitled", ""], $List$Empty$const),
    );
  } else {
    let first_name = defaults.head[0];
    _block = new Library(first_name, defaults);
  }
  let fallback = _block;
  let $ = storage_get(storage_key);
  if ($ instanceof Ok) {
    let raw = $[0];
    let $1 = decode_library(raw);
    if ($1 instanceof Ok) {
      let lib = $1[0];
      return lib;
    } else {
      return fallback;
    }
  } else {
    return fallback;
  }
}
