/** Legal, unambiguous parameter names emitted verbatim in Arduino C++.
 * Parameter IDs remain the stable identity of blueprint references.
 */
const cppReserved = new Set([
  'alignas','alignof','and','and_eq','asm','auto','bitand','bitor','bool','break','case',
  'catch','char','char8_t','char16_t','char32_t','class','compl','concept','const','consteval',
  'constexpr','constinit','const_cast','continue','co_await','co_return','co_yield','decltype',
  'default','delete','do','double','dynamic_cast','else','enum','explicit','export','extern',
  'false','float','for','friend','goto','if','inline','int','long','mutable','namespace','new',
  'noexcept','not','not_eq','nullptr','operator','or','or_eq','private','protected','public',
  'register','reinterpret_cast','requires','return','short','signed','sizeof','static',
  'static_assert','static_cast','struct','switch','template','this','thread_local','throw',
  'true','try','typedef','typeid','typename','union','unsigned','using','virtual','void',
  'volatile','wchar_t','while','xor','xor_eq',
  // Arduino defines these identifiers as macros / runtime symbols.
  'HIGH','LOW','INPUT','OUTPUT','INPUT_PULLUP','INPUT_PULLDOWN','Serial','Serial1',
  'Serial2','Serial3','String','byte','boolean','word',
])

export function isValidCppParameterName(name: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) &&
    !/^(__|_[A-Z])/.test(name) &&
    !cppReserved.has(name)
}
