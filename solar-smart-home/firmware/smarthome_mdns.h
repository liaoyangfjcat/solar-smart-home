// smarthome 用：在有限時間內查詢 xxx.local 的 IP（避免卡住超過 5 秒被看門狗重開機）
#pragma once
#include <string>
#include "mdns.h"
#include "esp_netif_ip_addr.h"

// host 例如 "vtsmartsolar.local" 或 "192.168.50.123"
// 回傳 IP 字串；查不到回傳空字串。最多等待 timeout_ms 毫秒。
inline std::string smarthome_resolve(const std::string &host, uint32_t timeout_ms) {
  const std::string suffix = ".local";
  if (host.size() <= suffix.size() ||
      host.compare(host.size() - suffix.size(), suffix.size(), suffix) != 0) {
    return host;  // 不是 .local，當作已經是 IP
  }
  std::string name = host.substr(0, host.size() - suffix.size());
  esp_ip4_addr_t addr;
  addr.addr = 0;
  if (mdns_query_a(name.c_str(), timeout_ms, &addr) != ESP_OK || addr.addr == 0) {
    return "";
  }
  char buf[16];
  snprintf(buf, sizeof(buf), IPSTR, IP2STR(&addr));
  return std::string(buf);
}
