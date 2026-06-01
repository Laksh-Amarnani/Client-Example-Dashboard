import streamlit as st
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
from plotly.subplots import make_subplots

st.set_page_config(
    page_title="Retail Sales Dashboard",
    page_icon="🛒",
    layout="wide",
    initial_sidebar_state="expanded"
)

st.markdown("""
<style>
    .metric-card {
        background: #1e1e2e;
        border-radius: 12px;
        padding: 20px;
        border-left: 4px solid;
        margin-bottom: 10px;
    }
    .block-container { padding-top: 1.5rem; }
    div[data-testid="metric-container"] {
        background: #1e1e2e;
        border-radius: 12px;
        padding: 16px 20px;
        border: 1px solid #2a2a3e;
    }
    div[data-testid="metric-container"] label { color: #a0a0b0 !important; font-size: 13px !important; }
    div[data-testid="metric-container"] div[data-testid="stMetricValue"] { color: #ffffff !important; font-size: 28px !important; }
    div[data-testid="metric-container"] div[data-testid="stMetricDelta"] { font-size: 13px !important; }
    .stSelectbox label, .stMultiSelect label { color: #a0a0b0 !important; }
    h1, h2, h3 { color: #ffffff !important; }
    .stApp { background-color: #13131f; }
    section[data-testid="stSidebar"] { background-color: #1a1a2e; }
</style>
""", unsafe_allow_html=True)

@st.cache_data
def load_data():
    df = pd.read_csv("train.csv")
    df["Order Date"] = pd.to_datetime(df["Order Date"], dayfirst=True)
    df["Ship Date"] = pd.to_datetime(df["Ship Date"], dayfirst=True)
    df["Year"] = df["Order Date"].dt.year
    df["Month"] = df["Order Date"].dt.to_period("M").astype(str)
    df["Month_dt"] = df["Order Date"].dt.to_period("M").dt.to_timestamp()
    return df

df = load_data()

# Sidebar filters
st.sidebar.markdown("## 🔍 Filters")
years = sorted(df["Year"].unique())
selected_years = st.sidebar.multiselect("Year", years, default=years)

regions = sorted(df["Region"].unique())
selected_regions = st.sidebar.multiselect("Region", regions, default=regions)

categories = sorted(df["Category"].unique())
selected_categories = st.sidebar.multiselect("Category", categories, default=categories)

segments = sorted(df["Segment"].unique())
selected_segments = st.sidebar.multiselect("Segment", segments, default=segments)

st.sidebar.markdown("---")
st.sidebar.markdown("**Built by Laksh Amarnani**")
st.sidebar.markdown("Python · Pandas · Streamlit · Plotly")

# Filter data
filtered = df[
    df["Year"].isin(selected_years) &
    df["Region"].isin(selected_regions) &
    df["Category"].isin(selected_categories) &
    df["Segment"].isin(selected_segments)
]

# Header
st.markdown("# 🛒 Retail Sales Dashboard")
st.markdown("##### Real-time insights for your business · Powered by Python & Streamlit")
st.markdown("---")

# KPI cards
total_sales = filtered["Sales"].sum()
total_orders = filtered["Order ID"].nunique()
avg_order = filtered.groupby("Order ID")["Sales"].sum().mean()
top_category = filtered.groupby("Category")["Sales"].sum().idxmax()

col1, col2, col3, col4 = st.columns(4)
with col1:
    st.metric("💰 Total Revenue", f"${total_sales:,.0f}", delta=f"{len(filtered)} transactions")
with col2:
    st.metric("📦 Total Orders", f"{total_orders:,}", delta="unique orders")
with col3:
    st.metric("🧾 Avg Order Value", f"${avg_order:,.0f}", delta="per order")
with col4:
    st.metric("🏆 Top Category", top_category, delta="highest revenue")

st.markdown("")

# Row 1: Monthly trend + Category breakdown
col1, col2 = st.columns([2, 1])

with col1:
    st.markdown("### 📈 Monthly Revenue Trend")
    monthly = filtered.groupby("Month_dt")["Sales"].sum().reset_index()
    monthly.columns = ["Month", "Sales"]
    monthly = monthly.sort_values("Month")
    
    fig_trend = px.area(
        monthly, x="Month", y="Sales",
        color_discrete_sequence=["#7c6af7"],
        template="plotly_dark"
    )
    fig_trend.update_traces(
        line=dict(width=2.5),
        fillcolor="rgba(124,106,247,0.15)"
    )
    fig_trend.update_layout(
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(30,30,46,0.8)",
        margin=dict(l=0, r=0, t=10, b=0),
        height=300,
        xaxis=dict(gridcolor="#2a2a3e", title=""),
        yaxis=dict(gridcolor="#2a2a3e", title="Revenue ($)", tickformat="$,.0f"),
        showlegend=False
    )
    st.plotly_chart(fig_trend, use_container_width=True)

with col2:
    st.markdown("### 🛍️ Sales by Category")
    cat_sales = filtered.groupby("Category")["Sales"].sum().reset_index()
    fig_pie = px.pie(
        cat_sales, values="Sales", names="Category",
        color_discrete_sequence=["#7c6af7", "#f97316", "#10b981"],
        template="plotly_dark",
        hole=0.5
    )
    fig_pie.update_traces(textinfo="percent+label", textfont_size=13)
    fig_pie.update_layout(
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        margin=dict(l=0, r=0, t=10, b=0),
        height=300,
        showlegend=False
    )
    st.plotly_chart(fig_pie, use_container_width=True)

# Row 2: Top products + Region + Segment
col1, col2, col3 = st.columns([2, 1.2, 1])

with col1:
    st.markdown("### 🏅 Top 10 Products by Revenue")
    top_products = (
        filtered.groupby("Product Name")["Sales"]
        .sum()
        .sort_values(ascending=True)
        .tail(10)
        .reset_index()
    )
    top_products["Product Name"] = top_products["Product Name"].str[:45]
    fig_bar = px.bar(
        top_products, x="Sales", y="Product Name",
        orientation="h",
        color="Sales",
        color_continuous_scale=["#3730a3", "#7c6af7", "#a78bfa"],
        template="plotly_dark"
    )
    fig_bar.update_layout(
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(30,30,46,0.8)",
        margin=dict(l=0, r=0, t=10, b=0),
        height=360,
        xaxis=dict(gridcolor="#2a2a3e", title="Revenue ($)", tickformat="$,.0f"),
        yaxis=dict(gridcolor="#2a2a3e", title=""),
        coloraxis_showscale=False
    )
    st.plotly_chart(fig_bar, use_container_width=True)

with col2:
    st.markdown("### 🌎 Sales by Region")
    region_sales = filtered.groupby("Region")["Sales"].sum().reset_index()
    fig_region = px.bar(
        region_sales.sort_values("Sales", ascending=False),
        x="Region", y="Sales",
        color="Sales",
        color_continuous_scale=["#0d9488", "#10b981", "#6ee7b7"],
        template="plotly_dark"
    )
    fig_region.update_layout(
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(30,30,46,0.8)",
        margin=dict(l=0, r=0, t=10, b=0),
        height=360,
        xaxis=dict(title=""),
        yaxis=dict(gridcolor="#2a2a3e", title="Revenue ($)", tickformat="$,.0f"),
        coloraxis_showscale=False
    )
    st.plotly_chart(fig_region, use_container_width=True)

with col3:
    st.markdown("### 👥 By Segment")
    seg_sales = filtered.groupby("Segment")["Sales"].sum().reset_index()
    fig_seg = px.bar(
        seg_sales.sort_values("Sales", ascending=False),
        x="Segment", y="Sales",
        color="Sales",
        color_continuous_scale=["#c2410c", "#f97316", "#fdba74"],
        template="plotly_dark"
    )
    fig_seg.update_layout(
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(30,30,46,0.8)",
        margin=dict(l=0, r=0, t=10, b=0),
        height=360,
        xaxis=dict(title=""),
        yaxis=dict(gridcolor="#2a2a3e", title="Revenue ($)", tickformat="$,.0f"),
        coloraxis_showscale=False
    )
    st.plotly_chart(fig_seg, use_container_width=True)

# Row 3: Sub-category breakdown
st.markdown("### 📊 Sub-Category Performance")
subcat = filtered.groupby(["Category", "Sub-Category"])["Sales"].sum().reset_index()
subcat = subcat.sort_values("Sales", ascending=False)
fig_subcat = px.bar(
    subcat, x="Sub-Category", y="Sales",
    color="Category",
    color_discrete_map={
        "Furniture": "#7c6af7",
        "Office Supplies": "#10b981",
        "Technology": "#f97316"
    },
    template="plotly_dark",
    barmode="group"
)
fig_subcat.update_layout(
    paper_bgcolor="rgba(0,0,0,0)",
    plot_bgcolor="rgba(30,30,46,0.8)",
    margin=dict(l=0, r=0, t=10, b=0),
    height=320,
    xaxis=dict(gridcolor="#2a2a3e", title=""),
    yaxis=dict(gridcolor="#2a2a3e", title="Revenue ($)", tickformat="$,.0f"),
    legend=dict(title="Category", bgcolor="rgba(0,0,0,0)")
)
st.plotly_chart(fig_subcat, use_container_width=True)

# Raw data expander
with st.expander("🔎 View Raw Data"):
    st.dataframe(
        filtered[["Order Date", "Customer Name", "Category", "Sub-Category", "Product Name", "Region", "Segment", "Sales"]]
        .sort_values("Order Date", ascending=False)
        .head(100),
        use_container_width=True
    )

st.markdown("---")
st.markdown("*Dashboard built with Python · Pandas · Plotly · Streamlit · by Laksh Amarnani*")
