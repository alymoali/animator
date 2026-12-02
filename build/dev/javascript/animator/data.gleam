//// The library of saved drawings. A drawing is a name and the source of its draw
//// function.

import gleam/int
import gleam/list
import gleam/result
import gleam/string

// ── localStorage (data_ffi.mjs) ───────────────────────────────────────────────

/// The string stored in localStorage under key, or an Error if there isn't one.
@external(javascript, "./data_ffi.mjs", "storageGet")
pub fn storage_get(key: String) -> Result(String, Nil)

/// Store value in localStorage under key, replacing anything already there. If that
/// isn't possible, this logs the reason to the browser console.
@external(javascript, "./data_ffi.mjs", "storageSet")
pub fn storage_set(key: String, value: String) -> Nil

// ── The new-drawing prompt (data_ffi.mjs) ─────────────────────────────────────

/// Prompt the user to name a new drawing; "" (empty string) means they
/// cancelled or left it blank.
@external(javascript, "./data_ffi.mjs", "promptDrawingName")
pub fn prompt_drawing_name() -> String

// ── Library Persistence ───────────────────────────────────────────────────────

const storage_key = "animator_library_v1"

pub type Library {
  Library(current: String, drawings: List(#(String, String)))
}

/// Save the open drawing name and all drawings to localStorage.
pub fn save_library(lib: Library) -> Nil {
  let encoded =
    encode_str(lib.current)
    <> list.fold(lib.drawings, "", fn(acc, entry) {
      let #(name, source) = entry
      acc <> encode_str(name) <> encode_str(source)
    })
  storage_set(storage_key, encoded)
}

/// Restore the library from localStorage, falling back to `defaults` if absent
/// or invalid.
pub fn load_library(defaults: List(#(String, String))) -> Library {
  let fallback = case defaults {
    [#(first_name, _), ..] -> Library(current: first_name, drawings: defaults)
    [] -> Library(current: "Untitled", drawings: [#("Untitled", "")])
  }

  case storage_get(storage_key) {
    Ok(raw) ->
      case decode_library(raw) {
        Ok(lib) -> lib
        Error(_) -> fallback
      }
    Error(_) -> fallback
  }
}

fn encode_str(s: String) -> String {
  let len = list.length(string.to_utf_codepoints(s))
  int.to_string(len) <> ":" <> s
}

fn decode_library(raw: String) -> Result(Library, Nil) {
  let cps = string.to_utf_codepoints(raw)
  use #(current, rest) <- result.try(decode_str(cps))
  use drawings <- result.try(decode_pairs(rest, []))
  case drawings {
    [] -> Error(Nil)
    [#(first_name, _), ..] -> {
      let resolved_current = case
        list.any(drawings, fn(entry) { entry.0 == current })
      {
        True -> current
        False -> first_name
      }
      Ok(Library(current: resolved_current, drawings: drawings))
    }
  }
}

fn decode_str(
  cps: List(UtfCodepoint),
) -> Result(#(String, List(UtfCodepoint)), Nil) {
  use #(len, after_colon) <- result.try(read_length(cps, []))
  let #(chunk, rest) = list.split(after_colon, len)
  case list.length(chunk) == len {
    True -> Ok(#(string.from_utf_codepoints(chunk), rest))
    False -> Error(Nil)
  }
}

fn read_length(
  cps: List(UtfCodepoint),
  acc: List(UtfCodepoint),
) -> Result(#(Int, List(UtfCodepoint)), Nil) {
  case cps {
    [] -> Error(Nil)
    [cp, ..rest] ->
      // 58 is ':'
      case string.utf_codepoint_to_int(cp) == 58 {
        True -> {
          let digits = acc |> list.reverse |> string.from_utf_codepoints
          use n <- result.try(int.parse(digits))
          case n >= 0 {
            True -> Ok(#(n, rest))
            False -> Error(Nil)
          }
        }
        False -> read_length(rest, [cp, ..acc])
      }
  }
}

fn decode_pairs(
  cps: List(UtfCodepoint),
  acc: List(#(String, String)),
) -> Result(List(#(String, String)), Nil) {
  case cps {
    [] -> Ok(list.reverse(acc))
    _ -> {
      use #(name, rest1) <- result.try(decode_str(cps))
      use #(source, rest2) <- result.try(decode_str(rest1))
      decode_pairs(rest2, [#(name, source), ..acc])
    }
  }
}