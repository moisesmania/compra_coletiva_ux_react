import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Role =
  | 'PARTICIPANTE'
  | 'ORGANIZADOR'
  | 'FORNECEDOR'
  | 'ENTREGADOR'
  | 'ADMIN';

type Offer = {
  id: number;
  product: string;
  base: number;
  min: number;
  max: number;
  tiers: { qty: number; discount: number }[];
  forecast: number;
};

type Group = {
  id: number;
  offerId: number;
  title: string;
  deadline: string;
  address: string;
  qty: number;
  status: 'ABERTO' | 'FECHADO' | 'CANCELADO';
  orders: {
    user: string;
    qty: number;
    paid: boolean;
    withdrawn: boolean;
    credit: number;
  }[];
  discount: number;
  pin: string;
  supplierConfirmed: boolean;
  courier: string;
};

type State = {
  offers: Offer[];
  groups: Group[];
  notices: string[];
};

const KEY = 'jacynal:workflow-demo:v1';

const seed: State = {
  offers: [
    {
      id: 1,
      product: 'Óleo de soja — caixa com 20 unidades',
      base: 108,
      min: 20,
      max: 100,
      tiers: [
        { qty: 20, discount: 3 },
        { qty: 50, discount: 7 },
        { qty: 80, discount: 10 },
      ],
      forecast: 72,
    },
    {
      id: 2,
      product: 'Arroz tipo 1 — fardo',
      base: 132,
      min: 15,
      max: 80,
      tiers: [
        { qty: 15, discount: 2 },
        { qty: 40, discount: 6 },
        { qty: 65, discount: 9 },
      ],
      forecast: 54,
    },
  ],
  groups: [
    {
      id: 1,
      offerId: 1,
      title: 'Compra coletiva — Nova Parnamirim',
      deadline: 'Hoje, 18:00',
      address:
        'Av. Abel Cabral, 1200 — Nova Parnamirim, Parnamirim/RN',
      qty: 42,
      status: 'ABERTO',
      orders: [
        {
          user: 'Mercadinho Central',
          qty: 15,
          paid: false,
          withdrawn: false,
          credit: 0,
        },
        {
          user: 'Mercadinho Dois Irmãos',
          qty: 12,
          paid: false,
          withdrawn: false,
          credit: 0,
        },
        {
          user: 'Mercadinho da Praça',
          qty: 15,
          paid: false,
          withdrawn: false,
          credit: 0,
        },
      ],
      discount: 3,
      pin: '4829',
      supplierConfirmed: false,
      courier: 'Não atribuído',
    },
  ],
  notices: [
    'Bem-vindo à demonstração da Compra Coletiva Jacynal.',
  ],
};

const roles: Role[] = [
  'PARTICIPANTE',
  'ORGANIZADOR',
  'FORNECEDOR',
  'ENTREGADOR',
  'ADMIN',
];

const money = (v: number) =>
  v.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

const pct = (g: Group, o: Offer) =>
  o.tiers
    .filter((t) => g.qty >= t.qty)
    .reduce((a, b) => Math.max(a, b.discount), 0);

export default function HomeScreen() {
  const [data, setData] = useState<State>(seed);
  const dataRef = useRef<State>(seed);
  const [ready, setReady] = useState(false);

  const [role, setRole] = useState<Role>('PARTICIPANTE');
  const [user, setUser] = useState('Mercadinho Central');

  const [product, setProduct] = useState('Café em pó — fardo');
  const [base, setBase] = useState('95');
  const [minimum, setMinimum] = useState('20');
  const [maximum, setMaximum] = useState('100');

  const [tier1, setTier1] = useState('20');
  const [tier2, setTier2] = useState('50');
  const [tier3, setTier3] = useState('80');

  const [discount1, setDiscount1] = useState('3');
  const [discount2, setDiscount2] = useState('7');
  const [discount3, setDiscount3] = useState('10');

  const [groupTitle, setGroupTitle] = useState(
    'Compra coletiva — Novo grupo'
  );
  const [deadline, setDeadline] = useState('Amanhã, 18:00');
  const [address, setAddress] = useState(
    'Rua principal, 100 — Centro, Parnamirim/RN'
  );

  const [selectedGroup, setSelectedGroup] = useState(1);
  const [quantity, setQuantity] = useState('10');
  const [courier, setCourier] = useState('Carlos Entregador');

  const [notice, setNotice] = useState('');
  const [refusalReason, setRefusalReason] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v) {
          try {
            const parsed = JSON.parse(v) as State;
            dataRef.current = parsed;
            setData(parsed);
          } catch {
            dataRef.current = seed;
            setData(seed);
          }
        }
      })
      .finally(() => setReady(true));
  }, []);

  const save = (next: State) => {
    dataRef.current = next;
    setData(next);
    void AsyncStorage.setItem(KEY, JSON.stringify(next));
  };

  const offers = data.offers;
  const groups = data.groups;

  const addNotice = (msg: string) => {
    const current = dataRef.current;
    const next = {
      ...current,
      notices: [msg, ...current.notices].slice(0, 30),
    };
    save(next);
    setNotice(msg);
  };

  const updateGroup = (
    id: number,
    fn: (g: Group) => Group
  ) =>
    save({
      ...data,
      groups: data.groups.map((g) =>
        g.id === id ? fn(g) : g
      ),
    });

  const card = (title: string, children: ReactNode) => (
    <View style={s.card}>
      <Text style={s.cardTitle}>{title}</Text>
      {children}
    </View>
  );

  // CORREÇÃO: agora o botão aceita uma chave exclusiva.
  const btn = (
    label: string,
    onPress: () => void,
    secondary = false,
    key?: string | number
  ) => (
    <Pressable
      key={key}
      onPress={onPress}
      style={[s.button, secondary && s.secondary]}
    >
      <Text
        style={[
          s.buttonText,
          secondary && s.secondaryText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );

  const field = (
    label: string,
    value: string,
    set: (v: string) => void,
    placeholder = ''
  ) => (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={set}
        placeholder={placeholder}
        style={s.input}
      />
    </View>
  );

  if (!ready) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" />
        <Text>Carregando demonstração...</Text>
      </View>
    );
  }

  const activeGroups = groups.filter(
    (g) => g.status === 'ABERTO'
  );

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.header}>
          <View>
            <Text style={s.kicker}>
              JACYNAL · COMPRA COLETIVA
            </Text>
            <Text style={s.title}>
              Painel de operações
            </Text>
            <Text style={s.muted}>
              Protótipo Expo + React Native Web
            </Text>
          </View>

          {btn(
            'Resetar demo',
            () => {
              save(seed);
              setNotice('Demonstração restaurada.');
            },
            true
          )}
        </View>

        <View style={s.roleBox}>
          <Text style={s.label}>
            Acessar como perfil de demonstração
          </Text>

          <View style={s.roleRow}>
            {roles.map((r) => (
              <Pressable
                key={r}
                onPress={() => {
                  setRole(r);
                  setUser(
                    r === 'PARTICIPANTE'
                      ? 'Mercadinho Central'
                      : r === 'ORGANIZADOR'
                        ? 'Joana Organizadora'
                        : r === 'FORNECEDOR'
                          ? 'Distribuidor Poty'
                          : r === 'ENTREGADOR'
                            ? 'Carlos Entregador'
                            : 'Administrador'
                  );
                }}
                style={[
                  s.role,
                  r === role && s.roleActive,
                ]}
              >
                <Text
                  style={[
                    s.roleText,
                    r === role && s.roleTextActive,
                  ]}
                >
                  {r}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={s.muted}>
            Sessão demonstrativa: {user} · {role}
          </Text>
        </View>

        {notice ? (
          <Text style={s.notice}>{notice}</Text>
        ) : null}

        {/* PERFIL FORNECEDOR */}
        {role === 'FORNECEDOR' && (
          <>
            {card(
              'Termômetro de demanda prevista',
              <>
                <Text style={s.body}>
                  Estimativa calculada a partir do histórico
                  fictício dos últimos ciclos e das reservas atuais.
                </Text>

                {offers.map((o) => (
                  <View key={o.id} style={s.line}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.itemTitle}>
                        {o.product}
                      </Text>
                      <Text style={s.muted}>
                        Sugestão: {o.forecast} unidades · lote
                        máximo {o.max}
                      </Text>
                    </View>
                    <Text style={s.metric}>
                      {o.forecast}
                    </Text>
                  </View>
                ))}
              </>
            )}

            {card(
              'Cadastrar nova oferta',
              <>
                {field('Produto', product, setProduct)}
                {field('Preço base (R$)', base, setBase)}
                {field(
                  'Quantidade mínima viável',
                  minimum,
                  setMinimum
                )}
                {field(
                  'Estoque máximo do lote',
                  maximum,
                  setMaximum
                )}

                <Text style={s.label}>
                  Faixas progressivas de desconto
                </Text>

                <View style={s.three}>
                  {field('Qtd. 1', tier1, setTier1)}
                  {field(
                    'Desconto %',
                    discount1,
                    setDiscount1
                  )}
                </View>

                <View style={s.three}>
                  {field('Qtd. 2', tier2, setTier2)}
                  {field(
                    'Desconto %',
                    discount2,
                    setDiscount2
                  )}
                </View>

                <View style={s.three}>
                  {field('Qtd. 3', tier3, setTier3)}
                  {field(
                    'Desconto %',
                    discount3,
                    setDiscount3
                  )}
                </View>

                {btn('Publicar oferta', () => {
                  const vals = [
                    Number(tier1),
                    Number(tier2),
                    Number(tier3),
                  ];

                  const ds = [
                    Number(discount1),
                    Number(discount2),
                    Number(discount3),
                  ];

                  if (
                    !product.trim() ||
                    !Number(base) ||
                    !Number(minimum) ||
                    Number(maximum) < Number(minimum) ||
                    vals.some(
                      (v, i) =>
                        !v || (i > 0 && v <= vals[i - 1])
                    ) ||
                    ds.some(
                      (v, i) =>
                        v < 0 ||
                        v > 100 ||
                        (i > 0 && v < ds[i - 1])
                    )
                  ) {
                    addNotice(
                      'Confira os dados da oferta e as faixas de desconto.'
                    );
                    return;
                  }

                  const next = {
                    ...data,
                    offers: [
                      ...data.offers,
                      {
                        id: Date.now(),
                        product,
                        base: Number(base),
                        min: Number(minimum),
                        max: Number(maximum),
                        tiers: vals.map((qty, i) => ({
                          qty,
                          discount: ds[i],
                        })),
                        forecast: Math.round(
                          (Number(minimum) +
                            Number(maximum)) /
                            2
                        ),
                      },
                    ],
                  };

                  save(next);
                  addNotice(
                    'Oferta publicada na demonstração.'
                  );
                })}
              </>
            )}

            {card(
              'Pedidos consolidados',
              <>
                {groups
                  .filter((g) => g.status === 'FECHADO')
                  .map((g) => (
                    <View
                      key={g.id}
                      style={s.subcard}
                    >
                      <Text style={s.itemTitle}>
                        {g.title}
                      </Text>

                      <Text>
                        {g.qty} unidades · {g.discount}%
                        de desconto
                      </Text>

                      <Text style={s.muted}>
                        Pagamentos:{' '}
                        {g.orders.filter((o) => o.paid).length}
                        /{g.orders.length} confirmados
                      </Text>

                      {btn(
                        'Confirmar consolidado e criar entrega',
                        () => {
                          if (
                            g.orders.some((o) => !o.paid)
                          ) {
                            addNotice(
                              'A confirmação só é permitida após todos os pagamentos.'
                            );
                            return;
                          }

                          updateGroup(g.id, (x) => ({
                            ...x,
                            supplierConfirmed: true,
                            courier:
                              x.courier === 'Não atribuído'
                                ? 'Aguardando atribuição'
                                : x.courier,
                          }));

                          addNotice(
                            'Pedido consolidado confirmado; entrega criada na demonstração.'
                          );
                        }
                      )}

                      {field(
                        'Motivo da recusa (obrigatório)',
                        refusalReason,
                        setRefusalReason
                      )}

                      {btn(
                        'Recusar pedido consolidado',
                        () => {
                          if (!refusalReason.trim()) {
                            addNotice(
                              'Informe o motivo da recusa.'
                            );
                            return;
                          }

                          updateGroup(g.id, (x) => ({
                            ...x,
                            status: 'CANCELADO',
                            supplierConfirmed: false,
                          }));

                          addNotice(
                            `Pedido consolidado recusado: ${refusalReason.trim()}`
                          );
                        },
                        true
                      )}

                      {field(
                        'Entregador atribuído',
                        courier,
                        setCourier
                      )}

                      {btn(
                        'Atribuir entregador',
                        () => {
                          if (!g.supplierConfirmed) {
                            addNotice(
                              'Confirme o consolidado antes de atribuir o entregador.'
                            );
                            return;
                          }

                          updateGroup(g.id, (x) => ({
                            ...x,
                            courier,
                          }));

                          addNotice('Entregador atribuído.');
                        },
                        true
                      )}
                    </View>
                  ))}

                {groups.every(
                  (g) => g.status !== 'FECHADO'
                ) ? (
                  <Text style={s.muted}>
                    Ainda não há pedidos consolidados.
                  </Text>
                ) : null}
              </>
            )}
          </>
        )}

        {/* PERFIL ORGANIZADOR */}
        {role === 'ORGANIZADOR' && (
          <>
            {card(
              'Abrir grupo de compra',
              <>
                {field(
                  'Nome do grupo',
                  groupTitle,
                  setGroupTitle
                )}

                <Text style={s.label}>Oferta</Text>

                {/* CORREÇÃO: cada botão recebe o ID da oferta. */}
                {offers.map((o) =>
                  btn(
                    `${o.product} · ${money(o.base)}`,
                    () => setSelectedGroup(-o.id),
                    selectedGroup !== -o.id,
                    o.id
                  )
                )}

                {field(
                  'Prazo de fechamento',
                  deadline,
                  setDeadline
                )}

                {field(
                  'Endereço do ponto único de entrega',
                  address,
                  setAddress
                )}

                {btn('Criar grupo', () => {
                  const chosen =
                    offers.find(
                      (o) =>
                        o.id === Math.abs(selectedGroup)
                    ) ?? offers[0];

                  const g: Group = {
                    id: Date.now(),
                    offerId: chosen.id,
                    title: groupTitle,
                    deadline,
                    address,
                    qty: 0,
                    status: 'ABERTO',
                    orders: [],
                    discount: 0,
                    pin: String(
                      Math.floor(1000 + Math.random() * 9000)
                    ),
                    supplierConfirmed: false,
                    courier: 'Não atribuído',
                  };

                  save({
                    ...data,
                    groups: [g, ...data.groups],
                  });

                  setSelectedGroup(g.id);
                  addNotice(
                    'Grupo criado e disponibilizado aos participantes.'
                  );
                })}
              </>
            )}

            {card(
              'Acompanhamento dos grupos',
              <>
                {groups.map((g) => (
                  <View
                    key={g.id}
                    style={s.subcard}
                  >
                    <Text style={s.itemTitle}>
                      {g.title}
                    </Text>

                    <Text>
                      {g.qty} unidades · {g.discount}%
                      desconto · {g.status}
                    </Text>

                    <Text style={s.muted}>
                      Prazo: {g.deadline} · {g.address}
                    </Text>

                    <Text style={s.muted}>
                      PIN reservado ao organizador: {g.pin}
                    </Text>

                    {g.status === 'ABERTO'
                      ? btn(
                          'Fechar grupo',
                          () => {
                            const o = offers.find(
                              (x) => x.id === g.offerId
                            )!;

                            if (g.qty < o.min) {
                              addNotice(
                                `Quantidade mínima não atingida (${o.min}).`
                              );
                              return;
                            }

                            updateGroup(g.id, (x) => ({
                              ...x,
                              status: 'FECHADO',
                              discount: pct(x, o),
                            }));

                            addNotice(
                              'Grupo fechado; desconto travado e pedido consolidado criado.'
                            );
                          },
                          true
                        )
                      : null}

                    <Text style={s.label}>
                      Conferência / retirada por participante
                    </Text>

                    <Text style={s.muted}>
                      A confirmação de retirada fica disponível
                      após o fornecedor confirmar o consolidado.
                    </Text>

                    {g.orders.map((ord) => (
                      <View
                        key={ord.user}
                        style={s.line}
                      >
                        <View style={{ flex: 1 }}>
                          <Text>
                            {ord.user} · {ord.qty} un.
                          </Text>
                          <Text style={s.muted}>
                            {ord.credit
                              ? `Crédito: ${money(ord.credit)}`
                              : 'Sem ocorrência registrada'}
                          </Text>
                        </View>

                        <Pressable
                          disabled={!g.supplierConfirmed}
                          onPress={() =>
                            updateGroup(g.id, (x) => ({
                              ...x,
                              orders: x.orders.map((v) =>
                                v.user === ord.user
                                  ? {
                                      ...v,
                                      withdrawn: !v.withdrawn,
                                    }
                                  : v
                              ),
                            }))
                          }
                          style={[
                            s.checkbox,
                            !g.supplierConfirmed && {
                              opacity: 0.45,
                            },
                          ]}
                        >
                          <Text>
                            {ord.withdrawn
                              ? '☑ Retirado'
                              : '□ Confirmar retirada'}
                          </Text>
                        </Pressable>
                      </View>
                    ))}

                    {g.status !== 'ABERTO'
                      ? btn(
                          'Ver rastreamento da entrega',
                          () =>
                            router.push({
                              pathname: '/rastreio/[id]',
                              params: { id: '1' },
                            }),
                          true
                        )
                      : null}
                  </View>
                ))}
              </>
            )}
          </>
        )}

        {/* PERFIL PARTICIPANTE */}
        {role === 'PARTICIPANTE' && (
          <>
            {card(
              'Conta participante da demonstração',
              <>
                <Text style={s.body}>
                  Alterne entre mercadinhos para testar pedidos
                  independentes.
                </Text>

                <View style={s.roleRow}>
                  {/* CORREÇÃO: cada botão recebe o nome como chave. */}
                  {[
                    'Mercadinho Central',
                    'Mercadinho Dois Irmãos',
                    'Mercadinho da Praça',
                  ].map((name) =>
                    btn(
                      name,
                      () => setUser(name),
                      user !== name,
                      name
                    )
                  )}
                </View>
              </>
            )}

            {card(
              'Grupos abertos no bairro',
              <>
                {activeGroups.map((g) => {
                  const o = offers.find(
                    (x) => x.id === g.offerId
                  )!;

                  const discount = pct(g, o);
                  const progress = Math.min(
                    100,
                    (g.qty / o.max) * 100
                  );

                  return (
                    <View
                      key={g.id}
                      style={s.subcard}
                    >
                      <Text style={s.itemTitle}>
                        {g.title}
                      </Text>

                      <Text>{o.product}</Text>

                      <Text style={s.muted}>
                        Prazo: {g.deadline} · {g.address}
                      </Text>

                      <View style={s.progressBg}>
                        <View
                          style={[
                            s.progressFill,
                            { width: `${progress}%` },
                          ]}
                        />
                      </View>

                      <Text style={s.muted}>
                        {g.qty}/{o.max} unidades · desconto
                        coletivo atual: {discount}%
                      </Text>

                      <Text style={s.body}>
                        Preço estimado:{' '}
                        {money(
                          o.base * (1 - discount / 100)
                        )}{' '}
                        por unidade
                      </Text>

                      {field(
                        'Quantidade desejada',
                        quantity,
                        setQuantity
                      )}

                      {btn(
                        'Aderir / atualizar pedido',
                        () => {
                          const q = Number(quantity);

                          if (
                            !q ||
                            q < 1 ||
                            g.qty - q > o.max
                          ) {
                            addNotice(
                              'Quantidade inválida ou limite do lote excedido.'
                            );
                            return;
                          }

                          const existing = g.orders.findIndex(
                            (x) => x.user === user
                          );

                          const orders = [...g.orders];

                          if (existing >= 0) {
                            orders[existing] = {
                              ...orders[existing],
                              qty: q,
                            };
                          } else {
                            orders.push({
                              user,
                              qty: q,
                              paid: false,
                              withdrawn: false,
                              credit: 0,
                            });
                          }

                          const qty = orders.reduce(
                            (sum, x) => sum + x.qty,
                            0
                          );

                          if (qty > o.max) {
                            addNotice(
                              'O pedido ultrapassa o estoque máximo do lote.'
                            );
                            return;
                          }

                          const next = {
                            ...g,
                            orders,
                            qty,
                            discount: pct(
                              { ...g, qty },
                              o
                            ),
                          };

                          updateGroup(g.id, () => next);

                          addNotice(
                            'Pedido registrado. A barra coletiva foi atualizada.'
                          );
                        }
                      )}

                      {g.orders.some(
                        (x) => x.user === user
                      )
                        ? btn(
                            'Cancelar meu pedido',
                            () => {
                              const orders = g.orders.filter(
                                (x) => x.user !== user
                              );

                              const qty = orders.reduce(
                                (sum, x) => sum + x.qty,
                                0
                              );

                              updateGroup(g.id, (x) => ({
                                ...x,
                                orders,
                                qty,
                                discount: pct(
                                  { ...x, qty },
                                  o
                                ),
                              }));

                              addNotice(
                                'Seu pedido foi cancelado.'
                              );
                            },
                            true
                          )
                        : null}
                    </View>
                  );
                })}

                {activeGroups.length === 0 ? (
                  <Text style={s.muted}>
                    Não existem grupos abertos no momento.
                  </Text>
                ) : null}
              </>
            )}

            {card(
              'Meus pedidos / histórico',
              <>
                {groups.flatMap((g) =>
                  g.orders
                    .filter((o) => o.user === user)
                    .map((o) => (
                      <View
                        key={`${g.id}-${o.user}`}
                        style={s.subcard}
                      >
                        <Text style={s.itemTitle}>
                          {g.title}
                        </Text>

                        <Text>
                          {o.qty} unidades · {g.discount}%
                          desconto
                        </Text>

                        <Text>
                          Valor final:{' '}
                          {money(
                            (offers.find(
                              (x) => x.id === g.offerId
                            )?.base ?? 0) *
                              o.qty *
                              (1 - g.discount / 100)
                          )}
                        </Text>

                        <Text>
                          Economia:{' '}
                          {money(
                            (offers.find(
                              (x) => x.id === g.offerId
                            )?.base ?? 0) *
                              o.qty *
                              (g.discount / 100)
                          )}
                        </Text>

                        <Text>
                          Status:{' '}
                          {o.paid
                            ? 'PAGO (SIMULADO)'
                            : g.status === 'FECHADO'
                              ? 'AGUARDANDO PAGAMENTO'
                              : 'AGUARDANDO FECHAMENTO'}
                        </Text>

                        {g.status === 'FECHADO' && !o.paid
                          ? btn(
                              'Simular pagamento confirmado',
                              () => {
                                updateGroup(g.id, (x) => ({
                                  ...x,
                                  orders: x.orders.map((v) =>
                                    v.user === user
                                      ? { ...v, paid: true }
                                      : v
                                  ),
                                }));

                                addNotice(
                                  'Pagamento simulado confirmado para o seu pedido.'
                                );
                              }
                            )
                          : null}

                        <Text>
                          Crédito por ocorrência: {money(o.credit)}
                        </Text>

                        <Text>
                          Retirada:{' '}
                          {o.withdrawn
                            ? 'RETIRADO'
                            : 'Aguardando retirada'}
                        </Text>

                        {g.supplierConfirmed
                          ? btn(
                              'Acompanhar entrega',
                              () =>
                                router.push({
                                  pathname: '/rastreio/[id]',
                                  params: { id: '1' },
                                }),
                              true
                            )
                          : null}
                      </View>
                    ))
                )}

                {!groups.some((g) =>
                  g.orders.some((o) => o.user === user)
                ) ? (
                  <Text style={s.muted}>
                    Seus pedidos aparecerão aqui.
                  </Text>
                ) : null}
              </>
            )}
          </>
        )}

        {/* PERFIL ENTREGADOR */}
        {role === 'ENTREGADOR' && (
          <>
            {card(
              'Minhas entregas',
              <>
                <Text style={s.body}>
                  Acesse a interface mobile-first, atualize os
                  status, simule o GPS, registre ocorrências e
                  valide o PIN.
                </Text>

                {btn(
                  'Abrir módulo de entregas',
                  () => router.push('/entregas/1')
                )}

                {btn(
                  'Abrir mapa de rastreamento',
                  () =>
                    router.push({
                      pathname: '/rastreio/[id]',
                      params: { id: '1' },
                    }),
                  true
                )}
              </>
            )}
          </>
        )}

        {/* PERFIL ADMINISTRADOR */}
        {role === 'ADMIN' && (
          <>
            {card(
              'Visão administrativa',
              <>
                <View style={s.stats}>
                  <View>
                    <Text style={s.metric}>
                      {offers.length}
                    </Text>
                    <Text style={s.muted}>Ofertas</Text>
                  </View>

                  <View>
                    <Text style={s.metric}>
                      {groups.length}
                    </Text>
                    <Text style={s.muted}>Grupos</Text>
                  </View>

                  <View>
                    <Text style={s.metric}>
                      {groups.reduce(
                        (n, g) => n + g.qty,
                        0
                      )}
                    </Text>
                    <Text style={s.muted}>Unidades</Text>
                  </View>
                </View>

                <Text style={s.body}>
                  Contas e perfis de demonstração: participante,
                  organizador, fornecedor, entregador e
                  administrador. A autorização definitiva deve
                  ser validada também no backend.
                </Text>
              </>
            )}
          </>
        )}

        {card(
          'Central de notificações',
          <>
            {data.notices.slice(0, 8).map((n, i) => (
              <Text
                key={`${n}-${i}`}
                style={s.noticeItem}
              >
                • {n}
              </Text>
            ))}

            {btn(
              'Limpar notificações',
              () => save({ ...data, notices: [] }),
              true
            )}
          </>
        )}

        <Text style={s.disclaimer}>
          MODO DEMONSTRAÇÃO: dados fictícios e persistência
          local no dispositivo/navegador. Pagamento, login por
          perfil e fluxo comercial estão simulados. Para uso real,
          conecte os serviços à API REST e valide permissões no
          servidor.
        </Text>
      </ScrollView>
    </View>
  );
}
const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:'#F4F7F5'},content:{width:'100%',maxWidth:1120,alignSelf:'center',padding:20,gap:16,paddingBottom:60},
 header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'},kicker:{fontSize:11,fontWeight:'900',letterSpacing:1.2,color:'#16734B'},title:{fontSize:29,fontWeight:'900',color:'#14251D',marginTop:5},muted:{fontSize:13,color:'#64746B',lineHeight:19},body:{fontSize:14,color:'#42534A',lineHeight:21},
 roleBox:{backgroundColor:'#E7F1EB',borderRadius:16,padding:16,gap:10},roleRow:{flexDirection:'row',flexWrap:'wrap',gap:8},role:{borderWidth:1,borderColor:'#CBD9D0',borderRadius:10,paddingVertical:10,paddingHorizontal:12,backgroundColor:'#fff'},roleActive:{backgroundColor:'#176B46',borderColor:'#176B46'},roleText:{fontSize:11,fontWeight:'800',color:'#355344'},roleTextActive:{color:'#fff'},
 card:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E1E9E4',borderRadius:16,padding:18,gap:12},cardTitle:{fontSize:18,fontWeight:'900',color:'#1B3025'},subcard:{backgroundColor:'#F8FAF8',borderRadius:12,borderWidth:1,borderColor:'#E5ECE7',padding:13,gap:9},itemTitle:{fontSize:15,fontWeight:'800',color:'#20382B'},line:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#E9EFEB'},metric:{fontSize:22,fontWeight:'900',color:'#16734B'},button:{backgroundColor:'#176B46',paddingVertical:13,paddingHorizontal:15,borderRadius:11,alignItems:'center',justifyContent:'center'},buttonText:{color:'#fff',fontWeight:'800',fontSize:13},secondary:{backgroundColor:'#EAF2ED',borderWidth:1,borderColor:'#C9D9CF'},secondaryText:{color:'#176B46'},field:{flex:1,minWidth:110,gap:5},label:{fontSize:12,fontWeight:'800',color:'#405348'},input:{minHeight:44,borderWidth:1,borderColor:'#D9E3DC',borderRadius:9,paddingHorizontal:11,backgroundColor:'#fff',fontSize:14,color:'#1D3025'},three:{flexDirection:'row',gap:8},progressBg:{height:11,backgroundColor:'#E5ECE7',borderRadius:20,overflow:'hidden'},progressFill:{height:11,backgroundColor:'#218456',borderRadius:20},checkbox:{padding:8,backgroundColor:'#EAF2ED',borderRadius:8},notice:{backgroundColor:'#E7F4EC',color:'#176B46',padding:12,borderRadius:10,fontWeight:'700'},noticeItem:{fontSize:13,color:'#42534A',lineHeight:20},disclaimer:{fontSize:12,lineHeight:19,color:'#68776F',padding:12,backgroundColor:'#EEF2EF',borderRadius:10},center:{flex:1,alignItems:'center',justifyContent:'center',gap:10},stats:{flexDirection:'row',justifyContent:'space-around'}
});
